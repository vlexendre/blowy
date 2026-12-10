/**
 * Cas d'usage des plans (docs/adr/0001-plans.md §4) : le Quartier, mes plans, la fiche, poser, « J’en suis », « Me
 * retirer », annuler, le chat du plan, le lendemain, les lieux, les cinq questions, la page publique, `Me.plans`, et
 * le plan tendu en fin de séance. Les règles viennent de `@blowy/domain` (`plans/`) ; la tablée ne s'écrit que par
 * `PlanTable` ; « qui voit qui » ne passe que par `Audience`.
 */
import { Inject, Injectable } from '@nestjs/common';
import { cityName, plansText, refusedText, zoneLabel } from '@blowy/content';
import type {
  MePlans,
  MyPlan,
  MyPlans,
  PlaceItem,
  PlaceProposal,
  PlaceProposalBody,
  PlanAfter,
  PlanAfterBody,
  PlanCard,
  PlanDetail,
  PlanMessage,
  PlanMessages,
  PlansHome,
  PlansQuery,
  PlansPreview,
  PlanByCode,
  PlansPreviewQuery,
  PosePlanBody,
  PublicPlan,
  Places,
  PlacesQuery,
  Tastes,
  TastesBody,
} from '@blowy/contract';
import {
  type Locale,
  type ModerationCategory,
  LIVE_PLAN_STATUSES,
  LAUNCH_CITIES,
  type OpenCity,
  isPlanCity,
  legacyPlanCity,
  openCityOfPoint,
  PLACE_PROPOSALS_PER_DAY,
  placeProposalProblem,
  PLAN_LIMITS,
  PLAN_WINDOWS,
  TASTE_QUESTION_IDS,
  TASTE_QUESTIONS,
  type PlanCity,
  type PosedPlan,
  type MySeatOnPlan,
  addDays,
  afterDueAt,
  canPose,
  canSit,
  canStillSit,
  canUseWomenOnly,
  capacityAllowed,
  cellOf,
  cellsAround,
  chatErasesAt,
  chatOpen,
  checkPlanTitle,
  classifyText,
  dayOf,
  decideModeration,
  distanceBand,
  distanceKm,
  entitlements,
  isActiveSeat,
  isPlanTerminal,
  isTasteChoice,
  minTable,
  nextPlanStatus,
  planCityOfZone,
  planMoment,
  planSchedule,
  tableOf,
  tastesDone,
  type Zone,
  zoneById,
  zoneOfPoint,
  zoneOfPostalCode,
  departementOfPostcode,
} from '@blowy/domain';
import { DomainError } from '../../../shared/errors';
import { ReportDesk } from '../../moderation/report-desk';
import { CreateLink } from '../../links/application/create-link.usecase';
import type { LinksRepository } from '../../links/ports';
import { LINKS } from '../../../shared/tokens';
import type { Profile } from '../../me/ports';
import { PlanModeration } from './plan-moderation';
import { PlanNotices } from './plan-notices';
import { PlanPresenter, faceSignature, seatKeyOf, speciesOnly } from '../interface/plan.presenter';
import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { PlanMessageRecord, PlanRecord } from '../ports';
import { PlanTable } from './plan-table';
import { type LoadedPlan, type PlanViewer, PlansCore } from './plans-core';

/** Plans lus pour le Quartier (une ville, une semaine). */
const HOME_SCAN = 400;
/** Aperçu public (D8) : trois plans au plus. */
const PREVIEW_MAX = 3;
/** Messages par page du chat. */
const CHAT_PAGE = 40;
/** Lieux rendus par une recherche. */
const PLACES_MAX = 60;
/** Rayon de recherche des lieux autour d'une zone (km). */
const PLACES_RADIUS_KM = 3;
/** Heure locale qui sert à dire « Confirmé dès 2 ou 3 » dans la liste des lieux (un début avant 22 h). */
const PLACE_HINT_HOUR = 20;
/** Plans posés relus pour le quota (une semaine et un jour de marge). */
const QUOTA_LOOKBACK_DAYS = 8;
const EXCERPT = 120;
/** Requête d'une image de visage : qui regarde, jusqu'à quand, signature (sinon introuvable, jamais une erreur 500). */
const FaceQuery = z.object({ u: z.string().uuid(), e: z.coerce.number().int().positive(), s: z.string().regex(/^[A-Za-z0-9_-]{32}$/) });
/** Voisins comptés seulement à partir de 5 (sinon on désignerait quelqu'un), lecture plafonnée. */
const NEIGHBORS_MIN = 5;
const NEIGHBORS_SCAN = 2000;

/** Un lieu (ou un point) est-il dans la ville ouverte donnée (son cercle) ? Une commune voisine dans le cercle en fait partie. */
const inCity = (city: OpenCity, p: { lat: number; lng: number }): boolean => openCityOfPoint([city], p) !== null;
/** Centre d'une ville, arrondi à 0,01° (~1 km) : assez pour la situer, rien de plus. */
const roundedCenter = (c: OpenCity): { latitude: number; longitude: number } => ({ latitude: Math.round(c.center.lat * 100) / 100, longitude: Math.round(c.center.lng * 100) / 100 });
/** Motif d'un signalement automatique (même table que le chat des liens et des groupes). */
const reasonOf = (c: ModerationCategory | null): string => (c === 'minor_sexual' ? 'mineur' : c === 'insult' || c === 'threat' || c === 'hate' ? 'harcelement' : 'contenu_inapproprie');
const excerpt = (text: string): string => (text.length > EXCERPT ? `${text.slice(0, EXCERPT - 1)}…` : text);

@Injectable()
export class PlansUseCases {
  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(PlanTable) private readonly table: PlanTable,
    @Inject(PlanPresenter) private readonly presenter: PlanPresenter,
    @Inject(ReportDesk) private readonly desk: ReportDesk,
    @Inject(PlanNotices) private readonly notices: PlanNotices,
    @Inject(CreateLink) private readonly createLink: CreateLink,
    @Inject(LINKS) private readonly links: LinksRepository,
    @Inject(PlanModeration) private readonly moderation: PlanModeration,
  ) {}

  // ── Lecture ────────────────────────────────────────────────────────────────
  /** Plans vivants d'une ville, visibles par `viewer`, pas encore commencés (les miens à part). */
  private async cityPlans(viewer: PlanViewer, area: OpenCity): Promise<{ others: LoadedPlan[]; mine: LoadedPlan[] }> {
    const today = this.core.today();
    const rows = await this.core.plans.listLive(cellsAround(area.center, area.radiusKm), today, addDays(today, 6), HOME_SCAN);
    const visible = await this.core.visible(viewer.profile, await this.core.loadMany(rows));
    const now = this.core.now();
    const me = viewer.profile.id;
    const isMine = (l: LoadedPlan) => l.plan.hostId === me || !!this.core.mySeat(l, me);
    return {
      others: visible.filter((l) => !isMine(l) && canStillSit(l.plan.startsAt, now) && planMoment(l.plan, now) !== null),
      mine: visible.filter(isMine),
    };
  }

  /** Mes plans en cours : vivants, ou finis dont le chat n'est pas encore effacé. */
  private async myLoaded(viewer: PlanViewer): Promise<LoadedPlan[]> {
    const me = viewer.profile.id;
    const seats = await this.core.seats.listForUser(me, ['pending', 'confirmed']);
    const plans = (await this.core.plans.findMany([...new Set(seats.map((s) => s.planId))])).filter(
      (p) => LIVE_PLAN_STATUSES.includes(p.status) || (p.status === 'ended' && p.chatErasedAt === null),
    );
    const loaded = await this.core.visible(viewer.profile, await this.core.loadMany(plans));
    return loaded.sort((a, b) => a.plan.startsAt.localeCompare(b.plan.startsAt));
  }

  async home(userId: string, query: PlansQuery, locale: Locale): Promise<PlansHome> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const wanted = query.cityId ?? query.city ?? viewer.city;
    const area = viewer.cities.find((c) => c.id === wanted) ?? (wanted === viewer.city ? viewer.cityInfo : null);
    // Une ville fermée (ou inconnue) : introuvable ; une autre ville ouverte : Minimoa+.
    if (!area) throw new DomainError('not_found');
    const city = area.id;
    if (city !== viewer.city && !viewer.plus) throw new DomainError('forbidden');
    const moment = query.moment ?? 'tonight';
    const now = this.core.now();
    const { others } = await this.cityPlans(viewer, area);
    // Cache court des affinités : le Quartier relit toute la ville (contre-revue).
    const known = await this.presenter.known(viewer, others, true);
    const ranked = await this.presenter.rank(viewer, others, known);
    const inMoment = ranked.filter((l) => planMoment(l.plan, now) === moment);
    const ctx = await this.presenter.withFaces(viewer, inMoment, await this.presenter.context(inMoment.flatMap((l) => (l.plan.hostId ? [l.plan.hostId] : []))));
    const plans = inMoment.flatMap((l) => {
      const card = this.presenter.card(viewer, l, ctx);
      return card ? [card] : [];
    });
    // Le plan mis en avant : le premier de la mise en avant, s'il a une phrase vraie à dire (sinon, rien n'est mis en avant).
    const top = inMoment[0];
    const topCard = plans[0];
    const line = top && topCard && topCard.id === top.plan.id ? await this.presenter.why(viewer, top, locale, known) : null;
    const featured = line && topCard ? { plan: { ...topCard, featured: true }, line } : null;
    await this.recordShowings(userId, plans.slice(featured ? 1 : 0));
    if (featured) await this.recordShowings(userId, [featured.plan], true);
    const zone = city === viewer.city && viewer.zone ? viewer.zone : null;
    const choice = (c: OpenCity) => ({ id: c.id, name: cityName(c.name, locale), mine: c.id === viewer.city, open: c.id === viewer.city || viewer.plus, center: roundedCenter(c) });
    return {
      // Anciennes builds : `city` et `cities` ne connaissent que les cinq villes de lancement.
      city: legacyPlanCity(area),
      cityOpen: viewer.cityOpen,
      cities: viewer.cities.filter((c) => isPlanCity(c.id)).map((c) => ({ id: c.id as PlanCity, name: cityName(c.name, locale), mine: c.id === viewer.city, open: c.id === viewer.city || viewer.plus })),
      cityId: city,
      cityName: cityName(area.name, locale),
      openCities: viewer.cities.map(choice),
      zone: zone ? { id: zone.id, name: zoneLabel(zone, locale) } : { id: city, name: cityName(area.name, locale) },
      moment,
      counts: {
        tonight: others.filter((l) => planMoment(l.plan, now) === 'tonight').length,
        weekend: others.filter((l) => planMoment(l.plan, now) === 'weekend').length,
      },
      featured,
      plans: featured ? plans.map((p) => (p.id === featured.plan.id ? featured.plan : p)) : plans,
      ...(zone ? { neighbors: await this.neighbors(viewer, zone) } : {}),
      mine: await this.presenter.mine(viewer, await this.myLoaded(viewer), locale),
    };
  }

  /**
   * Inscrits de la zone (nombre réel, personnes montrables à `viewer`, lui compris) ; null sous `NEIGHBORS_MIN` pour ne
   * désigner personne. Lecture plafonnée : le nombre peut être sous-estimé, jamais gonflé.
   */
  private async neighbors(viewer: PlanViewer, zone: Zone): Promise<number | null> {
    if (!zone.center) return null;
    const near = await this.core.userPlacesIn(cellsAround(zone.center, zone.radiusKm), NEIGHBORS_SCAN, viewer.profile.id);
    const inZone = near.filter((p) => zoneOfPoint(p.home)?.id === zone.id).map((p) => p.userId);
    // Usage `map` : ni mode discret, ni position non consentie. Arrondi au multiple de 5 inférieur (rien de précis).
    const shown = await this.core.audience.visibleIds(viewer.profile.id, inZone, 'map');
    const n = shown.size + (viewer.zone?.id === zone.id ? 1 : 0);
    return n >= NEIGHBORS_MIN ? Math.floor(n / NEIGHBORS_MIN) * NEIGHBORS_MIN : null;
  }

  /** La tournée : chaque plan montré à quelqu'un est compté une fois (nombre réel). */
  private async recordShowings(userId: string, cards: readonly PlanCard[], featured = false): Promise<void> {
    const at = this.core.stamp();
    for (const c of cards) await this.core.showings.record({ planId: c.id, userId, featured, shownAt: at, pushedAt: null });
  }

  async mine(userId: string, locale: Locale): Promise<MyPlans> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    return { plans: await this.presenter.mine(viewer, await this.myLoaded(viewer), locale) };
  }

  /**
   * D10 · Le plan d'un code de partage, pour qui est connecté : son identifiant s'il est visible pour moi (Audience :
   * blocages, suspension, « Entre filles », monde de revue, plan masqué ou retiré) ; sinon introuvable, sans dire pourquoi.
   */
  async byCode(userId: string, code: string): Promise<PlanByCode> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const plan = await this.core.plans.findByShareCode(code);
    if (!plan) throw new DomainError('not_found');
    const loaded = await this.core.visibleOne(viewer.profile, plan.id);
    return { planId: loaded.plan.id };
  }

  async detail(userId: string, planId: string, locale: Locale): Promise<PlanDetail> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    return this.presenter.detail(viewer, await this.core.visibleOne(viewer.profile, planId), locale);
  }

  // ── Poser, s'asseoir ───────────────────────────────────────────────────────
  /** Ni poser ni s'asseoir sans « Tu es », les 5 questions et la photo contrôlée. */
  private ready(viewer: PlanViewer): void {
    if (!viewer.profile.genderSetAt || !tastesDone(Object.keys(viewer.tastes))) throw new DomainError('profile_incomplete');
    if (!viewer.profile.selfieVerifiedAt) throw new DomainError('photo_required');
  }

  /** Mes places actives (pour `canSit`), avec le statut de leur plan. */
  private async mySeatsOnPlans(userId: string): Promise<MySeatOnPlan[] & { active: number }> {
    const seats = await this.core.seats.listForUser(userId, ['pending', 'confirmed']);
    const plans = await this.core.plans.findMany([...new Set(seats.map((s) => s.planId))]);
    const byId = new Map(plans.map((p) => [p.id, p]));
    const out = seats.flatMap((s) => {
      const p = byId.get(s.planId);
      return p ? [{ planId: p.id, localDay: p.localDay, startsAt: p.startsAt, planStatus: p.status, seatStatus: s.status }] : [];
    });
    // Nombre de places actives lu (comparé sous verrou à l'écriture : `takeChecked`, `createChecked`).
    return Object.assign(out, { active: seats.length });
  }

  /** Plans posés récemment, pour le quota (un plan sans invité, annulé, ne compte pas). */
  private async posed(userId: string): Promise<PosedPlan[] & { since: string }> {
    const since = new Date(this.core.now().getTime() - QUOTA_LOOKBACK_DAYS * 86_400_000).toISOString();
    const plans = await this.core.plans.listByHost(userId, since);
    const seats = await this.core.seats.listForPlans(plans.map((p) => p.id));
    const out = plans.map((p) => ({
      posedOn: dayOf(new Date(p.createdAt)),
      status: p.status,
      hadGuest: seats.some((s) => s.planId === p.id && s.role === 'guest'),
    }));
    return Object.assign(out, { since });
  }

  async pose(userId: string, body: PosePlanBody, locale: Locale): Promise<PlanDetail> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    this.ready(viewer);
    const womenOnly = body.womenOnly === true;
    if (womenOnly && !canUseWomenOnly(viewer.profile.gender)) throw new DomainError('forbidden');
    const title = checkPlanTitle(body.title, viewer.profile.locale, { womenOnly });
    if (!title.ok) {
      const reason = title.reason;
      throw new DomainError('title_refused', (l) => plansText.in(l).titleRefused[reason]);
    }
    const place = await this.core.places.find(body.placeId);
    // Un lieu validé, dans une ville ouverte ; hors de ma ville : Minimoa+.
    const placeCity = place ? openCityOfPoint(viewer.cities, place) : null;
    if (!place || place.status !== 'listed' || !placeCity || (!inCity(viewer.cityInfo, place) && !viewer.plus)) throw new DomainError('place_unlisted');
    const now = this.core.now();
    const schedule = planSchedule({ now, timeZone: place.timezone, day: body.day, time: body.time });
    if (!schedule.ok) throw new DomainError('plan_too_late');
    const min = minTable(place.kind, Math.floor(schedule.localStartMinutes / 60));
    if (!capacityAllowed(body.capacity, min)) throw new DomainError('invalid');
    const id = this.core.ids.uuid();
    const at = now.toISOString();
    const plan: PlanRecord = {
      id,
      hostId: userId,
      placeId: place.id,
      zoneId: place.zoneId,
      cell: cellOf({ lat: place.lat, lng: place.lng }),
      title: title.title,
      startsAt: schedule.startsAt,
      localDay: schedule.localDay,
      timezone: place.timezone,
      capacity: body.capacity,
      womenOnly,
      minTable: min,
      status: 'open',
      endReason: null,
      seatsVersion: 0,
      titleReview: 'pending',
      titleRisk: 0,
      titleReviewedAt: null,
      titleReviewedBy: null,
      shareCode: null,
      confirmedAt: null,
      endedAt: null,
      afterNotifiedAt: null,
      chatErasedAt: null,
      tookPlace: null,
      reviewWorld: viewer.profile.reviewWorld ?? null,
      createdAt: at,
    };
    // Quotas lus puis vérifiés sous verrou à l'écriture : deux poses simultanées ne passent pas toutes les deux.
    for (let attempt = 0; ; attempt++) {
      const posed = await this.posed(userId);
      const quota = canPose({ plus: viewer.plus, today: this.core.today(), posed });
      if (!quota.allowed) throw new DomainError('plan_limit');
      const mine = await this.mySeatsOnPlans(userId);
      const sit = canSit({ plan: { id, localDay: schedule.localDay, startsAt: schedule.startsAt }, mine });
      if (!sit.allowed) throw new DomainError('join_limit');
      if ((await this.core.plans.createChecked(plan, posed.since, posed.length, mine.active)) === 'created') break;
      if (attempt >= 2) throw new DomainError('conflict');
    }
    // Le code de partage ne bloque jamais la pose : s'il est pris, le plan ne se partage pas.
    if (!plan.reviewWorld) await this.core.plans.setShareCode(id, this.core.ids.code());
    // Relecture du titre après coup (IA), sans retarder la pose ; jamais pour le monde d'exemple de la revue d'Apple.
    if (!plan.reviewWorld) this.moderation.afterPose(id);
    const outcome = await this.table.settle(id, { actorId: userId });
    if (!outcome) throw new DomainError('not_found');
    return this.presenter.detail(viewer, outcome.loaded, locale);
  }

  async join(userId: string, planId: string, locale: Locale): Promise<PlanDetail> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const loaded = await this.core.visibleOne(viewer.profile, planId);
    // Idempotent : déjà assis (ou c'est mon plan), rien ne change.
    if (loaded.plan.hostId === userId || this.core.mySeat(loaded, userId)) return this.presenter.detail(viewer, loaded, locale);
    this.ready(viewer);
    const { plan } = loaded;
    // Une autre ville que la sienne : avec Minimoa+ seulement (la fiche reste lisible par un lien partagé).
    if (!inCity(viewer.cityInfo, loaded.place) && !viewer.plus) throw new DomainError('forbidden');
    if (isPlanTerminal(plan.status) || !canStillSit(plan.startsAt, this.core.now())) throw new DomainError('conflict');
    // Quotas lus puis vérifiés sous verrou à l'écriture : deux « J’en suis » simultanés ne dépassent pas la limite du jour.
    let taken: Awaited<ReturnType<typeof this.core.seats.takeChecked>> = 'retry';
    for (let attempt = 0; attempt < 3 && taken === 'retry'; attempt++) {
      const mine = await this.mySeatsOnPlans(userId);
      const sit = canSit({ plan, mine });
      if (!sit.allowed) throw new DomainError('join_limit');
      taken = await this.core.seats.takeChecked(plan.id, userId, 'guest', this.core.stamp(), mine.active);
    }
    if (taken === 'retry') throw new DomainError('conflict');
    if (taken === 'full') throw new DomainError('plan_full');
    // Place retirée (modération, blocage) ou plan disparu : rien n'est dit de plus.
    if (taken === 'closed' || taken === 'missing') throw new DomainError('not_found');
    const outcome = await this.table.settle(plan.id, { actorId: userId, joinedId: userId });
    if (!outcome) throw new DomainError('not_found');
    return this.presenter.detail(viewer, outcome.loaded, locale);
  }

  async leave(userId: string, planId: string, locale: Locale): Promise<PlanDetail> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    // « Me retirer » reste possible pour qui a une place active, même si le plan n'est plus visible pour lui (blocage).
    const raw = await this.core.load(planId);
    const loaded = raw && this.core.mySeat(raw, userId) ? raw : await this.core.visibleOne(viewer.profile, planId);
    if (loaded.plan.hostId === userId) throw new DomainError('forbidden');
    if (!this.core.mySeat(loaded, userId) || isPlanTerminal(loaded.plan.status)) return this.presenter.detail(viewer, loaded, locale);
    const outcome = await this.table.leave(loaded, userId, 'left');
    const after = outcome?.loaded ?? loaded;
    const [visible] = await this.core.visible(viewer.profile, [after]);
    const detail = await this.presenter.detail(viewer, after, locale);
    if (visible) return detail;
    // Plan qui n'existe plus pour moi (blocage) : le départ est fait, mais rien n'en est rendu (ni titre, ni places).
    const { faces: _faces, ...rest } = detail;
    return { ...rest, title: '', my: 'none', seats: [], venue: null, why: null, story: [], tour: null, chat: null, shareUrl: null };
  }

  async cancel(userId: string, planId: string, locale: Locale): Promise<PlanDetail> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const loaded = await this.core.visibleOne(viewer.profile, planId);
    if (loaded.plan.hostId !== userId) throw new DomainError('forbidden');
    const change = nextPlanStatus(loaded.plan, { kind: 'host_cancel' });
    if (change.changed && (await this.core.plans.update(planId, { status: change.status, endReason: change.endReason, endedAt: this.core.stamp() }, loaded.plan.status)))
      await this.notices.ended(loaded.plan, change.status, change.endReason, loaded.seats, userId);
    return this.presenter.detail(viewer, (await this.core.load(planId)) ?? loaded, locale);
  }

  // ── Chat du plan ───────────────────────────────────────────────────────────
  /** Le chat n'est lu et écrit que par une place confirmée (qui pose compris, une fois la tablée confirmée). */
  private async chatSeat(viewer: PlanViewer, planId: string): Promise<{ loaded: LoadedPlan; open: boolean }> {
    const loaded = await this.core.visibleOne(viewer.profile, planId);
    const seat = this.core.mySeat(loaded, viewer.profile.id);
    if (!seat || seat.status !== 'confirmed') throw new DomainError('forbidden');
    const { plan } = loaded;
    const open = plan.chatErasedAt === null && chatOpen(plan.localDay, plan.timezone, this.core.now()) && plan.status !== 'cancelled' && plan.status !== 'removed';
    return { loaded, open };
  }

  async messages(userId: string, planId: string, before: string | null, locale: Locale): Promise<PlanMessages> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const { loaded, open } = await this.chatSeat(viewer, planId);
    const erasesAt = chatErasesAt(loaded.plan.localDay, loaded.plan.timezone);
    if (!open) return { messages: [], nextBefore: null, erasesAt, closed: true };
    const rows = await this.core.messages.page(planId, before, CHAT_PAGE);
    return {
      messages: await this.presenter.messages(viewer, loaded, rows, locale),
      nextBefore: rows.length === CHAT_PAGE ? (rows[rows.length - 1]?.createdAt ?? null) : null,
      erasesAt,
      closed: false,
    };
  }

  async send(userId: string, planId: string, text: string, clientId: string | undefined, locale: Locale): Promise<PlanMessage> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const { loaded, open } = await this.chatSeat(viewer, planId);
    if (!open) throw new DomainError('plan_chat_closed');
    const verdict = classifyText(text, viewer.profile.locale);
    const decision = decideModeration('message', verdict);
    if (decision.outcome === 'block') {
      await this.desk.file({
        reporter: null,
        targetUser: userId,
        reason: reasonOf(decision.category),
        details: `Message du chat d’un plan non envoyé : « ${excerpt(text)} »`,
        source: 'filter',
        category: decision.category,
        explicitMinor: verdict.explicitMinor,
      });
      const category = decision.category;
      throw new DomainError('content_refused', (l) => refusedText(l, 'message', category));
    }
    const at = this.core.stamp();
    const record: PlanMessageRecord = { id: this.core.ids.uuid(), planId, authorKind: 'user', authorId: userId, kind: 'text', body: text, event: null, eventVars: {}, createdAt: at };
    await this.core.messages.add([record]);
    await this.core.seats.update(planId, userId, { lastReadAt: at });
    if (decision.outcome === 'flag') {
      await this.desk.file({ reporter: null, targetUser: userId, reason: reasonOf(decision.category), details: `Chat d’un plan : « ${excerpt(text)} »`, source: 'filter', category: decision.category });
    }
    // Un message retenu par le filtre (« flag ») part quand même : le push suit le message.
    await this.notices.message(planId, userId, loaded.seats);
    const [message] = await this.presenter.messages(viewer, loaded, [record], locale);
    if (!message) throw new DomainError('internal');
    return clientId ? { ...message, clientId } : message;
  }

  async read(userId: string, planId: string): Promise<void> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    await this.chatSeat(viewer, planId);
    await this.core.seats.update(planId, userId, { lastReadAt: this.core.stamp() });
  }

  // ── Le lendemain ───────────────────────────────────────────────────────────
  /** Le lendemain n'existe que pour une place qui a été confirmée. */
  private async afterSeat(viewer: PlanViewer, planId: string): Promise<{ loaded: LoadedPlan; open: boolean; people: Profile[] }> {
    const loaded = await this.core.visibleOne(viewer.profile, planId);
    const me = viewer.profile.id;
    const mine = loaded.seats.find((s) => s.userId === me);
    if (!mine || mine.confirmedAt === null || mine.status === 'removed') throw new DomainError('not_found');
    const { plan } = loaded;
    const now = this.core.now();
    const from = Date.parse(plan.startsAt);
    const until = Date.parse(afterDueAt(addDays(plan.localDay, PLAN_WINDOWS.afterOpenDays - 1), plan.timezone));
    const open = (plan.status === 'ended' || plan.status === 'confirmed') && now.getTime() >= from && now.getTime() < until;
    const others = loaded.seats.filter((s) => s.userId !== me && s.confirmedAt !== null && s.status !== 'removed').map((s) => s.userId);
    const people = await this.core.audience.visible(me, others, 'table');
    return { loaded, open, people };
  }

  async after(userId: string, planId: string): Promise<PlanAfter> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const { loaded, open, people } = await this.afterSeat(viewer, planId);
    const [sent, ctx] = await Promise.all([this.core.hellos.listFrom(planId, userId), this.presenter.context(people.map((p) => p.id))]);
    // Le lendemain : nets jusqu'à l'effacement du chat entre places confirmées, puis flous ; Minimoa+ n'y change rien.
    const seated = people.flatMap((p) => {
      const seat = loaded.seats.find((s) => s.userId === p.id);
      return seat ? [{ seat, profile: p }] : [];
    });
    const faces = await this.presenter.faces(viewer, loaded, seated, false);
    const urlOf = (id: string): string | null => {
      const seat = seated.find((x) => x.profile.id === id)?.seat;
      return seat ? (faces.get(seat.id)?.url ?? null) : null;
    };
    const mine = loaded.seats.find((s) => s.userId === userId);
    // Bonjour envoyé et lien entre nous (bonjour mutuel, ou lien déjà là) : l'app ouvre le chat.
    const linkOf = new Map<string, string>();
    for (const h of sent) {
      const [a, b] = userId < h.toUser ? [userId, h.toUser] : [h.toUser, userId];
      const link = await this.links.findBetween(a, b);
      if (link && link.status !== 'archived') linkOf.set(h.toUser, link.id);
    }
    return {
      plan: { id: loaded.plan.id, title: loaded.plan.title, localDay: loaded.plan.localDay, kind: loaded.place.kind },
      feeling: mine?.feeling ?? null,
      // Prénoms et identifiants des places confirmées : seulement tant que l'écran du lendemain est proposé (du début du
      // plan au 7e jour après, 10 h, heure du lieu) ; ensuite la liste disparaît.
      people: (open ? people : []).flatMap((p) => {
        const pet = ctx.pets.get(p.id);
        const linkId = linkOf.get(p.id);
        return pet ? [{ userId: p.id, displayName: p.displayName, avatarUrl: urlOf(p.id), pet, helloSent: sent.some((h) => h.toUser === p.id), ...(linkId ? { linkId } : {}) }] : [];
      }),
      open,
    };
  }

  async postAfter(userId: string, planId: string, body: PlanAfterBody): Promise<PlanAfter> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const { open, people } = await this.afterSeat(viewer, planId);
    if (!open) throw new DomainError('conflict');
    const at = this.core.stamp();
    if (body.feeling) await this.core.seats.update(planId, userId, { feeling: body.feeling, feelingAt: at });
    const allowed = new Set(people.map((p) => p.id));
    for (const to of body.hellos ?? []) {
      if (!allowed.has(to)) throw new DomainError('not_found');
      // Bonjour mutuel : le lien naît (`Link.originPlan`) ; l'autre est prévenu (`new_encounter`, variante `plan`).
      // Un blocage entre-temps : pas de lien (CreateLink refuse), le bonjour reste rangé.
      const { mutual } = await this.core.hellos.add({ planId, fromUser: userId, toUser: to, createdAt: at });
      if (mutual) await this.createLink.execute({ by: userId, with: to, notify: to, via: 'plan', originPlanId: planId }).catch((e: unknown) => {
        if (!(e instanceof DomainError)) throw e;
      });
    }
    return this.after(userId, planId);
  }

  // ── Lieux ──────────────────────────────────────────────────────────────────
  async searchPlaces(userId: string, query: PlacesQuery, locale: Locale = 'fr'): Promise<Places> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const zone = query.near ? zoneById(query.near) : viewer.zone;
    if (query.near && !zone) throw new DomainError('not_found');
    const center = zone?.center ?? viewer.cityInfo.center;
    // La ville ouverte du lieu cherché : la mienne, ou une autre avec Minimoa+ ; hors des villes ouvertes : rien.
    const area = openCityOfPoint(viewer.cities, center) ?? (zone ? null : viewer.cityInfo);
    if (!area) throw new DomainError('not_found');
    if (area.id !== viewer.city && !viewer.plus) throw new DomainError('forbidden');
    const found = (await this.core.places.searchListed(cellsAround(center, PLACES_RADIUS_KM), query.q?.trim() || null, PLACES_MAX)).filter((p) => inCity(area, p));
    const items: PlaceItem[] = found
      .map((p) => ({
        id: p.id,
        name: p.name,
        kind: p.kind,
        street: p.street,
        band: viewer.home ? distanceBand(distanceKm(viewer.home, { lat: p.lat, lng: p.lng })) : 'autour',
        minTable: minTable(p.kind, PLACE_HINT_HOUR),
      }));
    // Licence ODbL : la mention suit toute liste qui contient un lieu d'OpenStreetMap.
    const osm = found.some((p) => p.source === 'osm');
    return { places: items, ...(osm ? { attribution: plansText.in(locale).osmAttribution } : {}) };
  }

  /**
   * « Proposer un lieu » : un lieu public qui manque, toujours `draft` (relu à la main avant d'être proposé à quiconque).
   * Refusé tout de suite : texte qui parle d'un domicile ou d'un lieu privé, point à moins de 250 m de ma zone de domicile
   * (seulement si elle vient de ma position réelle : sinon la relecture humaine suffit), hors de ma ville ; trois
   * propositions par jour au plus. Qui propose n'est jamais montré à l'équipe.
   */
  async proposePlace(userId: string, body: PlaceProposalBody, locale: Locale): Promise<PlaceProposal> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const t = plansText.in(locale).placeRefused;
    const now = this.core.now();
    const since = new Date(now.getTime() - 86_400_000).toISOString();
    if ((await this.core.places.countProposedSince(userId, since)) >= PLACE_PROPOSALS_PER_DAY) throw new DomainError('rate_limited', () => t.limit);
    const point = { lat: body.point.latitude, lng: body.point.longitude };
    // Un lieu de ma ville ouverte. Sa zone : le quartier de la liste qui le couvre, sinon son code postal (`cp-38000`,
    // comme l'import), qui doit être du département de la ville ; sans code postal là-bas : on le demande.
    const city = inCity(viewer.cityInfo, point) ? viewer.cityInfo : null;
    const listed = zoneOfPoint(point);
    const byPostcode = !listed && body.postcode && departementOfPostcode(body.postcode) === city?.departement ? zoneOfPostalCode(body.postcode) : null;
    const zone = listed ?? byPostcode;
    const problem =
      !city || (!zone && body.postcode)
        ? 'far'
        : !zone
          ? 'postcode'
          : placeProposalProblem({ name: body.name, street: body.street ?? null, note: body.note ?? null, point, home: viewer.homeFromGps ? viewer.home : null, cityCenter: city.center, locale });
    if (problem || !zone || !city) throw new DomainError('content_refused', () => t[problem ?? 'far']);
    const at = this.core.stamp();
    const place = {
      id: this.core.ids.uuid(),
      zoneId: zone.id,
      city: city.id,
      departement: city.departement,
      name: body.name,
      kind: body.kind,
      street: body.street ?? null,
      lat: point.lat,
      lng: point.lng,
      cell: cellOf(point),
      timezone: 'Europe/Paris',
      source: 'suggestion',
      sourceRef: null,
      status: 'draft',
      reviewedAt: null,
      reviewedBy: null,
      createdAt: at,
      proposedBy: userId,
      note: body.note ?? null,
    } as const;
    // La limite du jour, revérifiée sous verrou (deux envois simultanés ne la dépassent pas).
    if ((await this.core.places.proposeChecked({ ...place, status: 'draft', source: 'suggestion' }, since, PLACE_PROPOSALS_PER_DAY)) === 'limit')
      throw new DomainError('rate_limited', () => t.limit);
    return { id: place.id, status: 'draft' };
  }

  // ── Les cinq questions ─────────────────────────────────────────────────────
  async tastes(userId: string, locale: Locale): Promise<Tastes> {
    this.core.assertPlansBuild();
    await this.core.profile(userId);
    const answers = await this.core.tastes.listForUser(userId);
    const t = plansText.in(locale);
    const mine = Object.fromEntries(answers.filter((a) => isTasteChoice(a.questionId, a.choice)).map((a) => [a.questionId, a.choice]));
    return {
      questions: TASTE_QUESTION_IDS.map((id) => {
        const q = t.tastes[id];
        return {
          id,
          text: q.text,
          choices: (TASTE_QUESTIONS[id] as readonly string[]).map((c) => {
            const choice = (q.choices as Record<string, { label: string; hint: string }>)[c];
            return { id: c, label: choice?.label ?? c, hint: choice?.hint ?? null };
          }),
        };
      }),
      answers: mine,
      done: tastesDone(Object.keys(mine)),
      daily: null,
      summary: TASTE_QUESTION_IDS.flatMap((id) => {
        const c = mine[id];
        const line = c ? (t.summary[id] as Record<string, string>)[c] : undefined;
        return line ? [line] : [];
      }),
    };
  }

  async answerTastes(userId: string, body: TastesBody, locale: Locale): Promise<Tastes> {
    this.core.assertPlansBuild();
    await this.core.profile(userId);
    if (body.answers.some((a) => !isTasteChoice(a.questionId, a.choice))) throw new DomainError('invalid');
    if (new Set(body.answers.map((a) => a.questionId)).size !== body.answers.length) throw new DomainError('invalid');
    const today = this.core.today();
    await this.core.tastes.put(body.answers.map((a) => ({ userId, questionId: a.questionId, choice: a.choice, source: 'onboarding', answeredOn: today })));
    return this.tastes(userId, locale);
  }

  // ── Aperçu public avant la connexion (D8, V7-Apercu) ───────────────────────
  /**
   * Les plans ouverts à venir d'une ville, pour qui n'a pas encore de compte : jamais « Entre filles » (on ne sait pas
   * qui regarde), ni masqués, ni retirés, ni du monde de revue, ni d'une personne suspendue ou supprimée. Ni prénom, ni
   * visage, ni lieu (`PublicPlan`, comme la page d'un plan partagé) ; un titre que l'équipe n'a pas encore relu est
   * remplacé par un titre neutre (« Un plan dans un bar »). `count` : nombre réel, 0 si rien (état vide honnête).
   */
  async preview(q: PlansPreviewQuery, locale: Locale): Promise<PlansPreview> {
    this.core.assertPlansBuild();
    const point = q.latitude !== undefined && q.longitude !== undefined ? { lat: q.latitude, lng: q.longitude } : null;
    const pointZone = point ? zoneOfPoint(point) : null;
    const cities = await this.core.openCities.forClient();
    const wanted = q.cityId ?? q.city ?? null;
    const area = wanted ? (cities.find((c) => c.id === wanted) ?? null) : openCityOfPoint(cities, point);
    const openCities = cities.map((c) => ({ id: c.id, name: cityName(c.name, locale), center: roundedCenter(c) }));
    if (!area) return { city: null, openCity: null, openCities, zone: null, count: 0, plans: [] };
    const zone = pointZone?.center && inCity(area, pointZone.center) ? pointZone : null;
    const today = this.core.today();
    const now = this.core.now();
    const rows = (await this.core.plans.listLive(cellsAround(area.center, area.radiusKm), today, addDays(today, 6), HOME_SCAN)).filter(
      (p) =>
        !p.reviewWorld &&
        !p.womenOnly &&
        !p.hiddenAt &&
        p.hostId !== null &&
        p.titleReview !== 'removed' &&
        canStillSit(p.startsAt, now) &&
        planMoment(p, now) !== null,
    );
    // Qui pose doit pouvoir être montré sur une page publique (Audience : ni suspendu, ni du monde de revue).
    const hostIds = [...new Set(rows.map((p) => p.hostId as string))];
    const [hosts, suspended] = await Promise.all([this.core.profiles.findByIds(hostIds), this.core.audience.suspendedAmong(hostIds)]);
    const shownHosts = new Set(hosts.filter((h) => !h.reviewWorld && !suspended.has(h.id)).map((h) => h.id));
    const plans = rows
      .filter((p) => shownHosts.has(p.hostId as string))
      .sort((a, b) => Number(b.zoneId === zone?.id) - Number(a.zoneId === zone?.id) || a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
    const loaded = await this.core.loadMany(plans.slice(0, PREVIEW_MAX));
    const views = await Promise.all(loaded.map((l) => this.publicView(l, locale)));
    return {
      city: { id: legacyPlanCity(area), name: cityName(isPlanCity(area.id) ? area.name : (LAUNCH_CITIES.find((c) => c.id === legacyPlanCity(area))?.name ?? area.name), locale) },
      openCity: { id: area.id, name: cityName(area.name, locale), center: roundedCenter(area) },
      openCities,
      zone: zone ? { id: zone.id, name: zoneLabel(zone, locale) } : null,
      count: plans.length,
      plans: views,
    };
  }

  // ── Page publique d'un plan partagé ────────────────────────────────────────
  async publicPlan(code: string, locale: Locale): Promise<PublicPlan> {
    const plan = await this.core.plans.findByShareCode(code);
    // Un plan retiré (modération, titre) n'a plus de page : rien n'en est dit.
    if (!plan || plan.reviewWorld || !plan.hostId || plan.status === 'removed' || plan.titleReview === 'removed' || plan.hiddenAt) throw new DomainError('not_found');
    const host = await this.core.audience.publiclyVisible(await this.core.profiles.findById(plan.hostId));
    if (!host) throw new DomainError('not_found');
    const loaded = (await this.core.loadMany([plan]))[0];
    if (!loaded) throw new DomainError('not_found');
    return this.publicView(loaded, locale);
  }

  /**
   * La forme publique d'un plan (page partagée, aperçu) : ni prénom, ni visage, ni lieu ; l'espèce seule des minimoas.
   * Un titre pas encore relu par l'équipe (il peut contenir un prénom, une adresse) est remplacé par un titre neutre.
   */
  private async publicView(loaded: LoadedPlan, locale: Locale): Promise<PublicPlan> {
    const { plan } = loaded;
    const now = this.core.now();
    // Minimoas des places : seulement des personnes montrables sur une page publique (Audience).
    const seatedProfiles = await this.core.profiles.findByIds(tableOf(loaded.seats).map((s) => s.userId));
    const shown = (await Promise.all(seatedProfiles.map((p) => this.core.audience.publiclyVisible(p)))).flatMap((p) => (p ? [p.id] : []));
    const active = tableOf(loaded.seats).filter((s) => shown.includes(s.userId));
    const ctx = await this.presenter.context(active.map((s) => s.userId));
    const zone = zoneById(plan.zoneId);
    const open = LIVE_PLAN_STATUSES.includes(plan.status) && canStillSit(plan.startsAt, now);
    return {
      title: plan.titleReview === 'ok' ? plan.title : plansText.in(locale).previewTitle[loaded.place.kind],
      startsAt: plan.startsAt,
      localDay: plan.localDay,
      moment: planMoment(plan, now),
      kind: loaded.place.kind,
      zone: { id: plan.zoneId, name: zone ? zoneLabel(zone, locale) : plan.zoneId },
      seatsTaken: tableOf(loaded.seats).length,
      capacity: plan.capacity,
      // Page publique : personne n'est nommé, l'espèce seule de chaque minimoa.
      pets: open ? active.flatMap((s) => (ctx.pets.get(s.userId) ? [speciesOnly(ctx.pets.get(s.userId)!)] : [])) : [],
      open,
    };
  }

  // ── Ailleurs dans l'app ────────────────────────────────────────────────────
  /** `Me.plans` : ce qu'il faut pour entrer dans Plans, et les limites du moment. */
  async mePlans(profile: Profile, plus: boolean): Promise<MePlans> {
    const [answers, posed] = await Promise.all([this.core.tastes.listForUser(profile.id), this.posed(profile.id)]);
    const quota = canPose({ plus, today: this.core.today(), posed });
    return {
      photoVerifiedAt: profile.selfieVerifiedAt ?? null,
      genderSetAt: profile.genderSetAt ?? null,
      tastesDone: tastesDone(answers.filter((a) => isTasteChoice(a.questionId, a.choice)).map((a) => a.questionId)),
      limits: { posePer: entitlements(plus).plansPosed, canPose: quota.allowed, poseNextOn: quota.nextOn, seatsPerPlanDay: PLAN_LIMITS.seatsPerPlanDay },
    };
  }

  /**
   * La relance de 17 h (`plan_featured`) : le premier plan de ce soir de la mise en avant, dans ma ville, si je n'ai pas
   * déjà une place ce soir ; compté dans la tournée comme mis en avant et poussé. Null s'il n'y a rien à tendre.
   */
  async featuredTonight(userId: string): Promise<{ planId: string } | null> {
    const viewer = await this.core.viewer(userId);
    if (!viewer.cityOpen) return null;
    const now = this.core.now();
    const today = this.core.today();
    if ((await this.myLoaded(viewer)).some((l) => l.plan.localDay === today && LIVE_PLAN_STATUSES.includes(l.plan.status))) return null;
    const { others } = await this.cityPlans(viewer, viewer.cityInfo);
    const [first] = await this.presenter.rank(viewer, others.filter((l) => planMoment(l.plan, now) === 'tonight'));
    if (!first) return null;
    const at = this.core.stamp();
    await this.core.showings.record({ planId: first.plan.id, userId, featured: true, shownAt: at, pushedAt: at });
    return { planId: first.plan.id };
  }

  /** Ville ouverte de la personne et son nom, ou null hors des villes ouvertes. */
  async cityOf(userId: string, locale: Locale): Promise<{ id: string; name: string } | null> {
    const viewer = await this.core.viewer(userId);
    return viewer.cityOpen ? { id: viewer.city, name: cityName(viewer.cityInfo.name, locale) } : null;
  }

  /**
   * Fin de la séance du jour : le plan que le minimoa tend ce soir dans ma ville (le premier de la mise en avant), sa
   * phrase et combien d'autres il y a ; et mon plan confirmé de ce soir, s'il existe.
   */
  async tonight(userId: string, locale: Locale): Promise<{ tonight: { plan: PlanCard; why: string | null; others: number } | null; mine: MyPlan | null }> {
    const viewer = await this.core.viewer(userId);
    const now = this.core.now();
    const { others } = await this.cityPlans(viewer, viewer.cityInfo);
    const tonightPlans = await this.presenter.rank(
      viewer,
      others.filter((l) => planMoment(l.plan, now) === 'tonight'),
    );
    const first = tonightPlans[0];
    let tonight: { plan: PlanCard; why: string | null; others: number } | null = null;
    if (first) {
      const ctx = await this.presenter.withFaces(viewer, [first], await this.presenter.context(first.plan.hostId ? [first.plan.hostId] : []));
      const card = this.presenter.card(viewer, first, ctx);
      if (card) {
        await this.recordShowings(userId, [card]);
        tonight = { plan: card, why: await this.presenter.why(viewer, first, locale), others: tonightPlans.length - 1 };
      }
    }
    const today = this.core.today();
    const myTonight = (await this.myLoaded(viewer)).filter(
      (l) => l.plan.status === 'confirmed' && l.plan.localDay === today && this.core.mySeat(l, userId)?.status === 'confirmed',
    );
    const [mine] = await this.presenter.mine(viewer, myTonight.slice(0, 1), locale);
    return { tonight, mine: mine ?? null };
  }

  // ── Sécurité depuis une tablée (V7-Securite) ─────────────────────────────────
  /**
   * Un plan que `viewerId` peut signaler ou d'où il peut bloquer : visible pour lui, ou il y a (eu) une place.
   * Introuvable sinon.
   */
  private async reachablePlan(viewerId: string, planId: string): Promise<LoadedPlan> {
    const loaded = await this.core.load(planId);
    if (!loaded) throw new DomainError('not_found');
    if (loaded.plan.hostId === viewerId || loaded.seats.some((s) => s.userId === viewerId)) return loaded;
    const viewer = await this.core.profile(viewerId);
    const [ok] = await this.core.visible(viewer, [loaded]);
    if (!ok) throw new DomainError('not_found');
    return ok;
  }

  /** La personne d'une place, par sa clé opaque (propre au plan) ; introuvable sinon. Jamais renvoyée à l'app. */
  private seatUser(loaded: LoadedPlan, seatKey: string): string {
    const seat = loaded.seats.find((s) => seatKeyOf(this.core.env.planSeatKeySecret, s) === seatKey);
    if (!seat) throw new DomainError('not_found');
    return seat.userId;
  }

  /**
   * Qui vise un signalement de plan : la personne donnée (qui pose ou une place du plan), la place `seatKey`, l'auteur
   * du message `planMessageId`, sinon qui pose. Rend aussi le plan (pour `reports.plan_id`).
   */
  async reportTarget(viewerId: string, i: { planId: string; userId?: string; seatKey?: string; planMessageId?: string }): Promise<{ targetUser: string; planId: string }> {
    const loaded = await this.reachablePlan(viewerId, i.planId);
    let target: string | null = null;
    if (i.planMessageId) {
      const m = await this.core.messages.find(i.planMessageId);
      if (!m || m.planId !== loaded.plan.id || !m.authorId) throw new DomainError('not_found');
      target = m.authorId;
    } else if (i.seatKey) target = this.seatUser(loaded, i.seatKey);
    else {
      // Sans clé de place : `userId` ne compte que pour une personne nommée pour le signaleur (même règle que l'écran :
      // places confirmées toutes deux, discussion ouverte) ; sinon il est ignoré et le signalement vise qui pose. Même
      // réponse que la personne soit à ce plan ou non (pas d'oracle).
      const mine = loaded.seats.find((x) => x.userId === viewerId);
      const theirs = i.userId ? loaded.seats.find((x) => x.userId === i.userId) : undefined;
      const named =
        mine?.status === 'confirmed' && theirs?.status === 'confirmed' && chatOpen(loaded.plan.localDay, loaded.plan.timezone, this.core.now());
      target = named && i.userId ? i.userId : loaded.plan.hostId;
    }
    if (!target || target === viewerId) throw new DomainError('invalid');
    return { targetUser: target, planId: loaded.plan.id };
  }

  /**
   * L'image d'un visage (route signée par `faceUrl`) : la signature et son échéance, puis le droit recalculé à la lecture
   * (Audience, `tableFace`, photo contrôlée). Introuvable dans tous les autres cas, sans dire pourquoi.
   */
  async faceImage(planId: string, seatKey: string, raw: Record<string, unknown>): Promise<{ bytes: Buffer; contentType: string; etag: string }> {
    const none = new DomainError('not_found');
    const q = FaceQuery.safeParse(raw);
    if (!q.success) throw none;
    const { u, e: exp, s: sig } = q.data;
    if (exp * 1000 < this.core.now().getTime()) throw none;
    const expected = faceSignature(this.core.env.planSeatKeySecret, u, planId, seatKey, exp);
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) throw none;
    // Une personne suspendue ne voit plus rien.
    if (await this.core.audience.isSuspended(u)) throw none;
    const viewer = await this.core.viewer(u).catch(() => null);
    const loaded = await this.core.load(planId);
    if (!viewer || !loaded) throw none;
    const seat = loaded.seats.find((x) => x.status !== 'removed' && seatKeyOf(this.core.env.planSeatKeySecret, x) === seatKey);
    if (!seat) throw none;
    const me = viewer.profile.id;
    const mine = loaded.seats.find((x) => x.userId === me);
    // Tablée partagée : deux places qui ont été confirmées, encore actives toutes deux, ou plan fini (lendemain).
    const shared =
      !!mine &&
      mine.status !== 'removed' &&
      mine.confirmedAt !== null &&
      seat.confirmedAt !== null &&
      (isPlanTerminal(loaded.plan.status) || (isActiveSeat(mine.status) && isActiveSeat(seat.status)));
    if (!shared && !(await this.core.visible(viewer.profile, [loaded]))[0]) throw none;
    const profile = seat.userId === me ? viewer.profile : (await this.core.audience.visible(me, [seat.userId], 'table'))[0];
    if (!profile?.avatarPath) throw none;
    const lendemain = !isActiveSeat(seat.status) || isPlanTerminal(loaded.plan.status);
    const face = this.presenter.faceOf(viewer, loaded, seat, profile, !lendemain);
    // Toujours ré-encodée (aucune métadonnée) ; floue : une vignette propre à ce plan et à cette place.
    const file = await this.presenter.faceBytes(profile.avatarPath, face, seatKey);
    if (!file) throw none;
    return { ...file, etag: `"${createHash('sha256').update(`${seatKey}:${exp}:${face}`).digest('base64url').slice(0, 16)}"` };
  }

  /** Bloquer depuis une tablée : la personne de la place `seatKey` (le blocage lui-même est fait par `Blocks`). */
  async blockTarget(viewerId: string, planId: string, seatKey: string): Promise<string> {
    const loaded = await this.reachablePlan(viewerId, planId);
    const target = this.seatUser(loaded, seatKey);
    if (target === viewerId) throw new DomainError('invalid');
    return target;
  }

  /** Place à la tablée qui n'est plus visible pour les autres (suspension) : retirée, la tablée recalculée. */
  async removeSeat(planId: string, userId: string): Promise<void> {
    const loaded = await this.core.load(planId);
    if (!loaded || !loaded.seats.some((s) => s.userId === userId && isActiveSeat(s.status))) return;
    await this.table.leave(loaded, userId, 'removed');
  }
}
