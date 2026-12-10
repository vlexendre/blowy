/**
 * Vues des plans pour la personne qui regarde (contrat `v7/plans.ts`). Règles de forme tenues ici :
 * - aucune réponse ne porte un genre ni la raison d'une attente ;
 * - avant confirmation de ma place : ni nom, ni voie, ni point du lieu (`venue` null), ni prénom d'autrui (sauf celui
 *   de qui pose), visages flous (`Audience.tableFace`) ;
 * - les nombres (`tour`, `seatsTaken`, compteurs) sont réels.
 */
import { createHmac } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { cheminText, plansText } from '@blowy/content';
import type { MyPlan, PlanCard, PlanDetail, PlanMessage, PlanSeat, PublicPet } from '@blowy/contract';
import {
  type DistanceBand,
  type Locale,
  type PlanMoment,
  DRINK_KINDS,
  RANK_POINTS,
  type RankPlan,
  type RankViewer,
  planTerms,
  tableStoryFacts,
  todayAgreement,
  chatErasesAt,
  chatOpen,
  distanceBand,
  distanceKm,
  entitlements,
  isActiveSeat,
  isPlanTerminal,
  localClock,
  planMoment,
  rankPlans,
  seatsTaken,
  shapeOf,
  shownPosition,
  tableOf,
} from '@blowy/domain';
import type { Storage } from '../../../integrations/storage/ports';
import { IMAGES, STORAGE } from '../../../shared/tokens';
import type { ImageProcessor } from '../../../integrations/images/ports';
import { AvatarBlurs } from '../../me/application/avatar-blurs';
import type { Profile } from '../../me/ports';
import { livePet, moodForShape } from '../../pets/application/pet-catch-up';
import { toPublicPet } from '../../pets/interface/pet.presenter';
import type { PlanMessageRecord, PlanSeatRecord } from '../ports';
import { type KnownPerson, PlanAffinities } from '../application/plan-affinities';
import { type LoadedPlan, type PlanViewer, PlansCore } from '../application/plans-core';

/** Ce qu'il faut pour écrire des cartes : minimoas des places et de qui pose. */
export interface CardContext {
  pets: Map<string, PublicPet>;
  /** Pile de visages par plan (`withFaces`) ; absente : pas de `faces` sur les cartes. */
  faces?: Map<string, NonNullable<PlanCard['faces']>>;
}

const SATURDAY = 5;
/** Adresse d'un visage : valable 5 à 10 minutes (arrondie par pas de 5 min, pour que le cache de l'app serve). */
const FACE_URL_MS = 5 * 60_000;
const FACE_URL_STEP_MS = 5 * 60_000;

/** Signature d'une adresse de visage (HMAC-SHA256, secret serveur) : qui regarde, quel plan, quelle place, jusqu'à quand. */
export const faceSignature = (secret: string, viewerId: string, planId: string, seatKey: string, exp: number): string =>
  createHmac('sha256', secret).update(`plan-face:${viewerId}:${planId}:${seatKey}:${exp}`).digest('base64url').slice(0, 32);
/** Messages relus pour trouver le dernier visible de l'aperçu. */
const PREVIEW_SCAN = 30;

/**
 * Minimoa d'une place non nommée (ADR §6, revue du 10/12) : l'espèce seule — ni nom ni tenue, qui permettraient de relier
 * une personne d'un plan à l'autre ou à son profil.
 */
export const speciesOnly = (pet: PublicPet): PublicPet => ({ name: '', species: pet.species, form: 'equilibre', mood: 'neutre', outfit: {} });

/**
 * Clé opaque et stable d'une place pour ce plan : ni identifiant, ni rang. HMAC-SHA256 de la clé de la ligne avec un
 * secret serveur : impossible à recalculer depuis un identifiant, et propre au plan (une ligne par plan et personne).
 */
export const seatKeyOf = (secret: string, seat: Pick<PlanSeatRecord, 'id'>): string => createHmac('sha256', secret).update(`plan-seat:${seat.id}`).digest('base64url').slice(0, 22);

@Injectable()
export class PlanPresenter {
  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(AvatarBlurs) private readonly blurs: AvatarBlurs,
    @Inject(STORAGE) private readonly storage: Storage,
    @Inject(IMAGES) private readonly images: ImageProcessor,
    @Inject(PlanAffinities) private readonly affinities: PlanAffinities,
  ) {}

  /** Minimoas publics des personnes données (qui pose, places). */
  async context(userIds: readonly string[]): Promise<CardContext> {
    const pets = await this.core.pets.findByOwners([...new Set(userIds)]);
    const now = this.core.now();
    const out = new Map<string, PublicPet>();
    for (const raw of pets) {
      const pet = livePet(raw, now);
      out.set(raw.ownerId, toPublicPet(pet, moodForShape(shapeOf(pet.needs))));
    }
    return { pets: out };
  }

  /**
   * Visage d'une place pour `viewer` (ADR §6, C10) : `tableFace` décide ; net seulement si la photo est contrôlée
   * (`avatarCheckedAt` posé, aucune photo en attente) — sinon la vignette floue. `plusFaces` : faux au lendemain
   * (Minimoa+ n'y change rien).
   */
  faceOf(viewer: PlanViewer, loaded: LoadedPlan, seat: PlanSeatRecord, profile: Profile, plusFaces = true): 'clear' | 'blurred' {
    const me = viewer.profile.id;
    const face = this.core.audience.tableFace({
      self: seat.userId === me,
      viewerConfirmed: this.core.mySeat(loaded, me)?.status === 'confirmed',
      seatConfirmed: seat.status === 'confirmed',
      chatOpen: chatOpen(loaded.plan.localDay, loaded.plan.timezone, this.core.now()),
      viewerPlus: plusFaces && entitlements(viewer.plus).planFaces,
      seatIsHost: seat.role === 'host' || seat.userId === loaded.plan.hostId,
    });
    const checked = !!profile.avatarPath && !!profile.avatarCheckedAt && !profile.selfiePendingPath;
    return face === 'clear' && checked ? 'clear' : 'blurred';
  }

  /**
   * L'image servie par la route des visages : la photo, toujours ré-encodée (sans EXIF ni GPS) ; floue, une vignette
   * propre à ce plan et à cette place (recadrage et bruit tirés de la clé), jamais la vignette commune.
   */
  async faceBytes(avatarPath: string, face: 'clear' | 'blurred', seatKey: string): Promise<{ bytes: Buffer; contentType: string } | null> {
    const original = await this.storage.read(avatarPath);
    if (!original) return null;
    const bytes = face === 'clear' ? await this.images.reencode(original.bytes) : await this.images.planBlurred(original.bytes, seatKey);
    return bytes ? { bytes, contentType: 'image/jpeg' } : null;
  }

  /**
   * Adresse d'un visage : jamais une adresse du stockage (elle contient l'identifiant de la personne) ; une route de
   * l'API, signée pour `viewer` et brève (5 à 10 min), qui recalcule le droit à chaque lecture (`faceImage`).
   */
  faceUrl(viewerId: string, planId: string, seatKey: string): string {
    const exp = Math.ceil((this.core.now().getTime() + FACE_URL_MS) / FACE_URL_STEP_MS) * (FACE_URL_STEP_MS / 1000);
    const sig = faceSignature(this.core.env.planSeatKeySecret, viewerId, planId, seatKey, exp);
    return `${this.core.env.apiUrl}/v1/plans/${planId}/faces/${seatKey}?u=${viewerId}&e=${exp}&s=${sig}`;
  }

  /**
   * Visages pour `viewer` des places données : net ou flou, et une adresse (route signée) si l'image existe ; sinon
   * `hidden` (le minimoa).
   */
  async faces(viewer: PlanViewer, loaded: LoadedPlan, seats: readonly { seat: PlanSeatRecord; profile: Profile }[], plusFaces = true): Promise<Map<string, { face: 'clear' | 'blurred' | 'hidden'; url: string | null }>> {
    const decided = seats.map((x) => ({ ...x, face: this.faceOf(viewer, loaded, x.seat, x.profile, plusFaces) }));
    return new Map(
      decided.map((d) => {
        // L'image (nette ou vignette propre au plan) naît de la photo de profil : il suffit qu'elle existe.
        const available = !!d.profile.avatarPath;
        const key = seatKeyOf(this.core.env.planSeatKeySecret, d.seat);
        return [d.seat.id, available ? { face: d.face, url: this.faceUrl(viewer.profile.id, loaded.plan.id, key) } : { face: 'hidden' as const, url: null }];
      }),
    );
  }

  band(viewer: Pick<PlanViewer, 'home'>, loaded: LoadedPlan): DistanceBand {
    return viewer.home ? distanceBand(distanceKm(viewer.home, { lat: loaded.place.lat, lng: loaded.place.lng })) : 'autour';
  }

  /** Moment d'un plan ; un plan passé ou lointain garde le moment de son jour (« ce soir » en semaine). */
  moment(loaded: LoadedPlan): PlanMoment {
    const m = planMoment(loaded.plan, this.core.now());
    if (m) return m;
    return localClock(new Date(loaded.plan.startsAt), loaded.plan.timezone).weekday >= SATURDAY ? 'weekend' : 'tonight';
  }

  /** Ce que sait le minimoa de `viewer` et des places actives des plans donnés (une lecture en lot). */
  async known(viewer: PlanViewer, loaded: readonly LoadedPlan[], cached = false): Promise<Map<string, KnownPerson>> {
    const ids = [viewer.profile.id, ...loaded.flatMap((l) => tableOf(l.seats).map((s) => s.userId))];
    return cached ? this.affinities.loadCached(ids, [viewer.profile.id]) : this.affinities.load(ids);
  }

  /** Forme d'un plan pour le domaine (`planTerms`, `rankPlans`). */
  private rankItem(viewer: PlanViewer, l: LoadedPlan, genderOf: ReadonlyMap<string, Profile['gender']>, known: ReadonlyMap<string, KnownPerson>): RankPlan {
    const active = tableOf(l.seats);
    const today = this.core.today();
    return {
      id: l.plan.id,
      kind: l.place.kind,
      band: this.band(viewer, l),
      localStartMinutes: localClock(new Date(l.plan.startsAt), l.plan.timezone).minutes,
      minTable: l.plan.minTable,
      seats: active.flatMap((s) => {
        const gender = genderOf.get(s.userId);
        return gender ? [{ gender, status: s.status, host: s.role === 'host', tastes: known.get(s.userId)?.tastes ?? {} }] : [];
      }),
      tableAffinity: this.affinities.meanAffinity(known, viewer.profile.id, active.map((s) => s.userId), today) ?? 0,
    };
  }

  private rankViewer(viewer: PlanViewer): RankViewer {
    return { userId: viewer.profile.id, gender: viewer.profile.gender, tastes: viewer.tastes };
  }

  /** Ordre de mise en avant pour `viewer` (goûts, tablée, proximité, urgence) ; aucun plan n'est retiré. */
  async rank(viewer: PlanViewer, loaded: readonly LoadedPlan[], known?: Map<string, KnownPerson>): Promise<LoadedPlan[]> {
    const seated = [...new Set(loaded.flatMap((l) => tableOf(l.seats).map((s) => s.userId)))];
    const [profiles, k] = await Promise.all([this.core.profiles.findByIds(seated), known ? Promise.resolve(known) : this.known(viewer, loaded)]);
    const genderOf = new Map(profiles.map((p) => [p.id, p.gender]));
    const items = loaded.map((l) => ({ ...this.rankItem(viewer, l, genderOf, k), loaded: l }));
    return rankPlans(this.rankViewer(viewer), items, this.core.today()).map((x) => x.loaded);
  }

  /**
   * « Pourquoi Nino te le montre » : la phrase du terme qui pèse le plus, née d'un fait vrai. Avant confirmation, jamais
   * de prénom ni de réponse : des comptes seulement ; jamais un genre (l'urgence « personne protégée » n'est pas dite).
   */
  async why(viewer: PlanViewer, loaded: LoadedPlan, locale: Locale, known?: Map<string, KnownPerson>): Promise<string | null> {
    const t = plansText.in(locale).why;
    const k = known ?? (await this.known(viewer, [loaded]));
    const active = tableOf(loaded.seats);
    const profiles = await this.core.profiles.findByIds(active.map((s) => s.userId));
    const terms = planTerms(this.rankViewer(viewer), this.rankItem(viewer, loaded, new Map(profiles.map((p) => [p.id, p.gender])), k));
    const me = viewer.profile.id;
    const others = active.filter((s) => s.userId !== me);
    const mine = k.get(me);
    const tablePhrase = (): string | null => {
      if (!mine || others.length === 0) return null;
      const today = this.core.today();
      const agree = todayAgreement(mine.answers, others.map((o) => k.get(o.userId)?.answers ?? []), today);
      // Les réponses ne sont dites qu'à partir de deux autres personnes (jamais celles d'une personne seule).
      if (agree.agreed >= 3 && others.length >= 2) return t.answers(agree.agreed, agree.answered);
      if (mine.care.rythme === 'quotidien') {
        const n = others.filter((o) => k.get(o.userId)?.care.rythme === 'quotidien').length;
        if (n > 0) return t.careDaily(n);
      }
      if (mine.care.attention === 'devance') {
        const n = others.filter((o) => k.get(o.userId)?.care.attention === 'devance').length;
        if (n > 0) return t.careAhead(n);
      }
      return null;
    };
    const tastePhrase = (): string | null => {
      if (terms.tastes.includes('quartier')) return viewer.tastes.quartier === 'arrive' ? t.hostKnows : t.hostNew;
      if (terms.tastes.includes('table')) return viewer.tastes.table === 'lance' ? t.tableListens : t.tableTalks;
      // La phrase suit le type de lieu du plan (un verre : bar, bistrot, café ; un truc à faire : le reste sauf restaurant).
      if (terms.tastes.includes('envie')) return DRINK_KINDS.includes(loaded.place.kind) ? t.drink : t.activity;
      if (terms.tastes.includes('fin') && viewer.tastes.fin === 'tot') return t.early;
      return null;
    };
    const candidates: [number, () => string | null][] = [
      [terms.almost, () => t.almost],
      [terms.table, tablePhrase],
      [terms.taste, tastePhrase],
      [terms.proximity >= RANK_POINTS.proximity.quartier ? terms.proximity : 0, () => t.near],
    ];
    const ordered = candidates.map((c, i) => ({ w: c[0], phrase: c[1], i })).filter((c) => c.w > 0).sort((a, b) => b.w - a.w || a.i - b.i);
    for (const c of ordered) {
      const phrase = c.phrase();
      if (phrase) return phrase;
    }
    return null;
  }

  /**
   * L'histoire de la tablée (C4) : pour une place confirmée d'un plan confirmé, trois phrases au plus, nées de faits
   * partagés par deux personnes au moins de la tablée confirmée. Prénoms des places confirmées seulement.
   */
  async story(viewer: PlanViewer, loaded: LoadedPlan, locale: Locale): Promise<{ named: string[]; shared: string[] }> {
    const none = { named: [], shared: [] };
    const me = viewer.profile.id;
    if (loaded.plan.status !== 'confirmed' || this.core.mySeat(loaded, me)?.status !== 'confirmed') return none;
    const confirmed = loaded.seats.filter((s) => s.status === 'confirmed');
    const visible = await this.core.audience.visibleIds(me, confirmed.map((s) => s.userId).filter((id) => id !== me), 'table');
    const members = confirmed.filter((s) => s.userId === me || visible.has(s.userId));
    if (members.length < 2) return none;
    const today = this.core.today();
    const [known, profiles] = await Promise.all([this.affinities.load(members.map((s) => s.userId), today), this.core.profiles.findByIds(members.map((s) => s.userId))]);
    const storyMembers = await Promise.all(
      members.map(async (s) => {
        const k = known.get(s.userId);
        return { userId: s.userId, tastes: k?.tastes ?? {}, tags: await this.affinities.tagsOf(k?.answers ?? []), care: k?.care ?? { rythme: null, geste: null, moment: null, attention: null } };
      }),
    );
    const t = plansText.in(locale).story;
    const tags = cheminText.in(locale).tags as Readonly<Record<string, string>>;
    const nameOf = new Map(profiles.map((p) => [p.id, p.displayName]));
    const names = (ids: readonly string[]): string => {
      const list = ids.map((id) => nameOf.get(id) ?? '').filter(Boolean);
      return list.length <= 1 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} ${t.and} ${list[list.length - 1]}`;
    };
    const facts = tableStoryFacts(me, storyMembers, today).filter((f) => f.kind !== 'answer' || tags[f.tag]);
    const s = plansText.in(locale).storyShared;
    return {
      named: facts.map((f) => (f.kind === 'complement' ? t.complement(names(f.others), f.trait) : f.kind === 'answer' ? t.answer(names(f.others), tags[f.tag]!, f.today) : t.care(names(f.others), f.withViewer, f.value))),
      // Carte partagée : les mêmes faits, des nombres à la place des prénoms (moi compris quand j'en suis).
      shared: facts.map((f) =>
        f.kind === 'complement' ? s.complement : f.kind === 'answer' ? s.answer(f.total, tags[f.tag]!, f.today) : s.care(f.total, f.value),
      ),
    };
  }

  card(viewer: Pick<PlanViewer, 'home'>, loaded: LoadedPlan, ctx: CardContext): PlanCard | null {
    const { plan, place } = loaded;
    const hostPet = plan.hostId ? ctx.pets.get(plan.hostId) : undefined;
    if (!hostPet) return null;
    return {
      id: plan.id,
      title: plan.title,
      startsAt: plan.startsAt,
      moment: this.moment(loaded),
      place: { kind: place.kind, band: this.band(viewer, loaded) },
      spot: (({ lat, lng }) => ({ latitude: lat, longitude: lng }))(shownPosition({ lat: place.lat, lng: place.lng }, plan.id)),
      seatsTaken: seatsTaken(loaded.seats),
      capacity: plan.capacity,
      womenOnly: plan.womenOnly,
      featured: false,
      hostPet,
      ...(ctx.faces?.has(plan.id) ? { faces: ctx.faces.get(plan.id) } : {}),
    };
  }

  /** Ma place : aucune, en attente, confirmée, ou c'est mon plan. */
  my(loaded: LoadedPlan, userId: string): MyPlan['my'] {
    if (loaded.plan.hostId === userId) return 'host';
    const seat = this.core.mySeat(loaded, userId);
    if (!seat) return 'none';
    return seat.status === 'confirmed' ? 'confirmed' : 'pending';
  }

  /** Visages des places actives vues par `viewer` (Audience `table`), par ordre d'arrivée. */
  async faceViews(viewer: PlanViewer, loaded: readonly LoadedPlan[]): Promise<Map<string, { seat: PlanSeatRecord; profile: Profile; face: 'clear' | 'blurred' | 'hidden'; url: string | null }[]>> {
    const me = viewer.profile.id;
    const ids = [...new Set(loaded.flatMap((l) => tableOf(l.seats).map((s) => s.userId)))];
    const visible = await this.core.audience.visible(me, ids, 'table');
    const profileOf = new Map<string, Profile>([[me, viewer.profile], ...visible.map((p) => [p.id, p] as const)]);
    const out = new Map<string, { seat: PlanSeatRecord; profile: Profile; face: 'clear' | 'blurred' | 'hidden'; url: string | null }[]>();
    for (const l of loaded) {
      const list = tableOf(l.seats)
        .filter((s) => profileOf.has(s.userId))
        .map((seat) => ({ seat, profile: profileOf.get(seat.userId) as Profile }));
      const faces = await this.faces(viewer, l, list);
      out.set(
        l.plan.id,
        list.map((x) => ({ ...x, ...(faces.get(x.seat.id) ?? { face: 'hidden' as const, url: null }) })),
      );
    }
    return out;
  }

  /** La pile de visages des cartes (D1) : visage, adresse, minimoa ; jamais de prénom ni d'identifiant. */
  async withFaces(viewer: PlanViewer, loaded: readonly LoadedPlan[], ctx: CardContext): Promise<CardContext> {
    const views = await this.faceViews(viewer, loaded);
    const more = await this.context([...views.values()].flat().map((f) => f.seat.userId).filter((id) => !ctx.pets.has(id)));
    for (const [k, v] of more.pets) ctx.pets.set(k, v);
    const faces = new Map<string, NonNullable<PlanCard['faces']>>();
    for (const [planId, list] of views) {
      faces.set(
        planId,
        list.flatMap((f) => {
          const pet = ctx.pets.get(f.seat.userId);
          // Qui pose (prénom donné) et soi : le minimoa entier ; les autres places : l'espèce seule.
          const whole = f.seat.role === 'host' || f.seat.userId === viewer.profile.id;
          return pet ? [{ face: f.face, avatarUrl: f.url, pet: whole ? pet : speciesOnly(pet) }] : [];
        }),
      );
    }
    return { ...ctx, faces };
  }

  /** Les places de la tablée vues par `viewer`, visages et prénoms selon `tableFace`. */
  private async seats(viewer: PlanViewer, loaded: LoadedPlan, ctx: CardContext): Promise<PlanSeat[]> {
    const me = viewer.profile.id;
    const views = (await this.faceViews(viewer, [loaded])).get(loaded.plan.id) ?? [];
    return views.flatMap(({ seat, profile, face, url }) => {
      const pet = ctx.pets.get(seat.userId);
      if (!pet) return [];
      const host = seat.role === 'host';
      // Prénom et identifiant seulement entre places confirmées, jusqu'à l'effacement du chat, et pour soi.
      const named =
        seat.userId === me ||
        (this.core.mySeat(loaded, me)?.status === 'confirmed' && seat.status === 'confirmed' && chatOpen(loaded.plan.localDay, loaded.plan.timezone, this.core.now()));
      return [
        {
          key: seatKeyOf(this.core.env.planSeatKeySecret, seat),
          host,
          me: seat.userId === me,
          face,
          avatarUrl: url,
          pet: named || host ? pet : speciesOnly(pet),
          userId: named ? seat.userId : null,
          displayName: named || host ? profile.displayName : null,
        },
      ];
    });
  }

  async detail(viewer: PlanViewer, loaded: LoadedPlan, locale: Locale): Promise<PlanDetail> {
    const { plan, place } = loaded;
    const me = viewer.profile.id;
    const ctx = await this.withFaces(viewer, [loaded], await this.context([...(plan.hostId ? [plan.hostId] : []), ...tableOf(loaded.seats).map((s) => s.userId)]));
    const card = this.card(viewer, loaded, ctx);
    if (!card) throw new Error('plan sans minimoa de qui pose');
    const my = this.my(loaded, me);
    const confirmedSeat = my === 'confirmed' || (my === 'host' && this.core.mySeat(loaded, me)?.status === 'confirmed');
    const knowsVenue = my === 'host' || my === 'confirmed';
    const [seats, tour, unread, plusFaces] = await Promise.all([
      this.seats(viewer, loaded, ctx),
      my === 'host' ? this.tour(loaded) : Promise.resolve(null),
      confirmedSeat ? this.unread(loaded, me) : Promise.resolve(0),
      this.plusFaces(viewer, loaded),
    ]);
    return {
      ...card,
      status: plan.status,
      my,
      seats,
      venue: knowsVenue
        ? {
            name: place.name,
            kind: place.kind,
            street: place.street,
            point: { latitude: place.lat, longitude: place.lng },
            ...(place.source === 'osm' ? { attribution: plansText.in(locale).osmAttribution } : {}),
          }
        : null,
      why: my === 'none' ? await this.why(viewer, loaded, locale) : null,
      ...(await this.story(viewer, loaded, locale).then((st) => ({ story: st.named, ...(st.named.length > 0 ? { storyShared: st.shared } : {}) }))),
      tour,
      chat: confirmedSeat ? { erasesAt: chatErasesAt(plan.localDay, plan.timezone), unread } : null,
      shareUrl: plan.shareCode ? `${this.core.env.webUrl.replace(/\/$/, '')}/p/${plan.shareCode}` : null,
      ...(my === 'none' && place.city !== viewer.city && !viewer.plus ? { plusRequired: true } : {}),
      minTable: plan.minTable,
      plusFaces,
    };
  }

  /**
   * D9 · Ce que Minimoa+ montrerait sur cette fiche : 1 si au moins une place deviendrait nette pour moi avec Minimoa+
   * (`tableFace` avec `viewerPlus`, photo contrôlée, ni la mienne ni celle de qui pose), sinon 0. Jamais un compte exact :
   * la différence avec les places prises dirait combien attendent. 0 pour un membre Minimoa+, au lendemain, ou quand
   * rien ne changerait.
   */
  async plusFaces(viewer: PlanViewer, loaded: LoadedPlan): Promise<number> {
    if (entitlements(viewer.plus).planFaces || isPlanTerminal(loaded.plan.status)) return 0;
    const me = viewer.profile.id;
    const others = tableOf(loaded.seats).filter((s) => s.userId !== me && s.status === 'confirmed' && s.role !== 'host' && s.userId !== loaded.plan.hostId);
    if (others.length === 0) return 0;
    const shown = await this.core.audience.visible(me, others.map((s) => s.userId), 'table');
    const profileOf = new Map(shown.map((p) => [p.id, p]));
    const plusViewer: PlanViewer = { ...viewer, plus: true };
    const gained = others.some((seat) => {
      const profile = profileOf.get(seat.userId);
      return !!profile && this.faceOf(viewer, loaded, seat, profile) !== 'clear' && this.faceOf(plusViewer, loaded, seat, profile) === 'clear';
    });
    return gained ? 1 : 0;
  }

  /** La tournée (qui pose) : personnes à qui le plan a été montré, et celles qui y ont une place (« ont dit oui »). */
  private async tour(loaded: LoadedPlan): Promise<{ shown: number; joined: number }> {
    const shown = await this.core.showings.countForPlan(loaded.plan.id);
    // Maquette V7-Tournee : « Mon minimoa a parlé à 12 minimoas. 3 ont dit oui. » : les oui en cours (places actives).
    const joined = loaded.seats.filter((s) => s.role === 'guest' && isActiveSeat(s.status)).length;
    return { shown: Math.max(shown, joined), joined };
  }

  /** Auteurs possibles du chat (places du plan) que `userId` ne voit pas (Audience `table`) : leurs messages ne comptent pas. */
  async hiddenAuthors(loaded: LoadedPlan, userId: string): Promise<string[]> {
    const others = [...new Set(loaded.seats.map((s) => s.userId).filter((id) => id !== userId))];
    const visible = await this.core.audience.visibleIds(userId, others, 'table');
    return others.filter((id) => !visible.has(id));
  }

  async unread(loaded: LoadedPlan, userId: string): Promise<number> {
    const seat = loaded.seats.find((s) => s.userId === userId);
    if (!seat || seat.status !== 'confirmed') return 0;
    const hidden = await this.hiddenAuthors(loaded, userId);
    // Tout le chat compte tant qu'il n'a pas été lu (l'annonce de la confirmation comprise).
    return this.core.messages.countUnread(loaded.plan.id, userId, seat.lastReadAt, hidden);
  }

  /** Un de mes plans (Quartier, « Plans en cours ») : carte, ma place, dernier message (place confirmée), non lus. */
  async mine(viewer: PlanViewer, loaded: readonly LoadedPlan[], locale: Locale): Promise<MyPlan[]> {
    const me = viewer.profile.id;
    const ctx = await this.withFaces(viewer, loaded, await this.context(loaded.flatMap((l) => (l.plan.hostId ? [l.plan.hostId] : []))));
    const confirmed = loaded.filter((l) => this.core.mySeat(l, me)?.status === 'confirmed');
    // Dernier message visible (un auteur que l'Audience cache n'apparaît pas dans l'aperçu).
    const latest = new Map<string, PlanMessageRecord>();
    for (const l of confirmed) {
      const hidden = new Set(await this.hiddenAuthors(l, me));
      const last = (await this.core.messages.page(l.plan.id, null, PREVIEW_SCAN)).find((m) => !(m.authorId && hidden.has(m.authorId)));
      if (last) latest.set(l.plan.id, last);
    }
    const authors = await this.core.profiles.findByIds([...new Set([...latest.values()].flatMap((m) => (m.authorId ? [m.authorId] : [])))]);
    const out: MyPlan[] = [];
    for (const l of loaded) {
      const card = this.card(viewer, l, ctx);
      if (!card) continue;
      const last = latest.get(l.plan.id);
      const author = last?.authorId ? authors.find((a) => a.id === last.authorId) : undefined;
      out.push({
        ...card,
        status: l.plan.status,
        my: this.my(l, me),
        lastMessage: last ? { authorName: author?.displayName ?? null, body: this.text(last, locale), at: last.createdAt } : null,
        unread: await this.unread(l, me),
      });
    }
    return out;
  }

  /** Texte d'un message : le sien, ou la phrase de l'événement dans la langue de la requête. */
  text(m: PlanMessageRecord, locale: Locale): string {
    if (m.kind === 'text') return m.body ?? '';
    const t = plansText.in(locale);
    const name = m.eventVars.name || t.someone;
    const minimoa = m.eventVars.minimoa ?? '';
    switch (m.event) {
      case 'seat_joined':
        return t.events.seat_joined(name);
      case 'seat_left':
        return t.events.seat_left(name);
      case 'confirmed':
        return t.events.confirmed;
      case 'icebreaker':
        return t.events.icebreaker(minimoa);
      case 'day_of':
        return t.events.day_of(minimoa);
      default:
        return '';
    }
  }

  /** Messages du chat (place confirmée) : auteurs nommés seulement s'ils sont à la tablée confirmée et visibles. */
  async messages(viewer: PlanViewer, loaded: LoadedPlan, rows: readonly PlanMessageRecord[], locale: Locale): Promise<PlanMessage[]> {
    const me = viewer.profile.id;
    const confirmed = loaded.seats.filter((s) => s.status === 'confirmed' || (s.confirmedAt !== null && !isActiveSeat(s.status)));
    const authorIds = [...new Set(rows.flatMap((m) => (m.authorId && m.authorId !== me ? [m.authorId] : [])))];
    const visible = await this.core.audience.visibleIds(me, authorIds, 'table');
    const names = new Map((await this.core.profiles.findByIds([...visible])).map((p) => [p.id, p.displayName]));
    const hostPet = loaded.plan.hostId ? await this.core.pets.findByOwner(loaded.plan.hostId) : null;
    return rows.flatMap((m): PlanMessage[] => {
      if (m.authorKind === 'user' && m.authorId && m.authorId !== me && !visible.has(m.authorId)) return [];
      const seat = m.authorId ? confirmed.find((s) => s.userId === m.authorId) : undefined;
      const author: PlanMessage['author'] = m.authorKind === 'pet' ? 'pet' : m.authorKind === 'system' ? 'system' : m.authorId === me ? 'me' : 'other';
      return [
        {
          id: m.id,
          author,
          authorName:
            author === 'pet' ? (m.eventVars.minimoa ?? hostPet?.name ?? null) : author === 'me' ? viewer.profile.displayName : author === 'other' ? (m.authorId ? (names.get(m.authorId) ?? null) : null) : null,
          seatKey: seat && author !== 'pet' && author !== 'system' ? seatKeyOf(this.core.env.planSeatKeySecret, seat) : null,
          kind: m.kind,
          body: this.text(m, locale),
          createdAt: m.createdAt,
        },
      ];
    });
  }
}
