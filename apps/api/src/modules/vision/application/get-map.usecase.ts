import { Inject, Injectable } from '@nestjs/common';
import { textOf, visionText } from '@blowy/content';
import { BLUR_GRID_METERS, type GeoPoint, MATCH_RADIUS_KM, type Species, ZONE_RADIUS_KM, cellsAround, dayOf, distanceKm, entitlements, farSummary, mapSpotlight, shownPosition, snapToGrid } from '@blowy/domain';
import type { Env } from '../../../config/env';
import { isLean } from '../../../shared/lean-build';
import type { Clock } from '../../../shared/clock';
import { DomainError } from '../../../shared/errors';
import { CLOCK, ENCOUNTERS, ENV, LINKS, PETS, PROFILES } from '../../../shared/tokens';
import { RITUAL_STATES } from '../../rituels/tokens';
import type { RitualStatesRepository } from '../../rituels/ports';
import type { EncountersRepository } from '../../encounters/ports';
import type { LinksRepository } from '../../links/ports';
import type { Profile, ProfilesRepository } from '../../me/ports';
import { livePet } from '../../pets/application/pet-catch-up';
import type { PetRecord, PetsRepository } from '../../pets/ports';
import { Audience } from '../../safety/application/audience';
import type { CachedMatch, PlacesRepository } from '../ports';
import { PLACES } from '../tokens';
import { Matchmaker } from './matchmaker';

/** Minimoas montrés au plus sur une carte. */
export const PIN_CAP = 100;
/** Silhouettes floues au plus au-delà de la zone. */
export const BLUR_CAP = 24;
/** Rayon par défaut quand Minimoa+ regarde ailleurs. */
export const ELSEWHERE_RADIUS_KM = 10;

export interface MapQueryInput {
  lat?: number;
  lng?: number;
  radiusKm?: number;
  /** « 1 » : aussi `everyone`, tous les minimoas de la zone (vraie carte). */
  everyone?: '1';
  /** Ids présentés aujourd'hui selon l'app (virgules) : nets seulement s'ils sont aussi compatibles et dans la zone. */
  known?: string;
}

/** Au plus autant de minimoas dans `everyone` (le contrat le borne aussi). */
export const EVERYONE_CAP = 60;
/** Positions lues au plus pour `everyone`. */
const EVERYONE_READ = 300;
/** Ids « présentés aujourd'hui » lus au plus dans `known`. */
const KNOWN_CAP = 20;

/** Un minimoa de la zone (`everyone`) : `profile` et `pet` seulement s'il est net (connu ou Minimoa+). */
export interface MapEveryoneResult {
  position: GeoPoint;
  species: Species | null;
  compatible: boolean;
  relation: 'none' | 'linked' | 'waved' | 'waved_you' | 'suggested';
  profile?: Profile;
  pet?: PetRecord;
  /** Personne dont la pastille montre la photo (vignette floue, ou nette si `sharp`) : jamais envoyée telle quelle. */
  photoOf: Pick<Profile, 'id' | 'avatarPath'>;
  /** Une des cinq photos nettes du jour (`mapSpotlight`), parmi celles qui l'acceptent. */
  sharp: boolean;
}

/** Où vous en êtes : rien · tu as salué · on t'a salué (avec la rencontre à accepter). */
export type PinRelation = { kind: 'none' } | { kind: 'waved' } | { kind: 'waved_you'; encounterId: string };

export interface MapPinResult {
  profile: Profile;
  pet: PetRecord;
  match: CachedMatch;
  relation: PinRelation;
  /** Venu dans l'app aujourd'hui (pastille verte, jamais l'heure). */
  activeToday: boolean;
}

export interface MapResult {
  status: 'ok' | 'no_location';
  scope: 'zone' | 'everywhere';
  center: GeoPoint | null;
  radiusKm: number;
  pins: MapPinResult[];
  /** Au-delà de la zone (gratuit) : vraies personnes compatibles, dont `strong` à 85 % ou plus ; positions grossières. */
  beyond: { count: number; strong: number; blurred: GeoPoint[] };
  /** Sans Minimoa+ (builds « une idée ») : compatibles dans le rayon, en silhouettes et un nombre ; `pins` vide. */
  /** `species` : l'espèce du minimoa de chaque silhouette (même ordre que `blurred`), pour un médaillon sans visage ni nom. */
  around?: { count: number; blurred: GeoPoint[]; species?: Species[] };
  /** Tous les minimoas de la zone (`?everyone=1`). */
  everyone?: MapEveryoneResult[];
  /** Nombre de minimoas visibles dans la zone (avant la limite `EVERYONE_CAP`). */
  everyoneTotal?: number;
  discreet: boolean;
  canChangeCity: boolean;
}

/**
 * La carte « Autour de toi ». Builds « une idée » (décision du 13 déc. 2026), sans Minimoa+ : aucun minimoa ni aucune
 * position, seulement des silhouettes floues (~2 km) et un nombre dans son rayon de présentations (10 km, `around`), puis
 * au-delà jusqu'à 20 km (`beyond`). Anciennes builds, sans Minimoa+ : sa zone (~1,5 km) autour de son centre, carte
 * fixe ; au-delà, un nombre et des silhouettes floues. Minimoa+ : toute la carte (autour de son centre ou d'un point demandé). Positions toujours arrondies et
 * décalées, tirées de la zone du domicile (jamais du dernier relevé). Personnes en mode discret : jamais montrées.
 * Mêmes règles que les rencontres : une personne déjà liée (lien vivant, fantôme ou archivé) ou dont un coucou a été
 * refusé (dans un sens ou dans l'autre) n'apparaît pas, ni en repère ni dans les silhouettes ; un coucou en attente
 * est dit sur le repère (`waved`, `waved_you`).
 */
@Injectable()
export class GetMap {
  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(PETS) private readonly pets: PetsRepository,
    @Inject(Audience) private readonly audience: Audience,
    @Inject(Matchmaker) private readonly matchmaker: Matchmaker,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(LINKS) private readonly links: LinksRepository,
    @Inject(ENCOUNTERS) private readonly encounters: EncountersRepository,
    @Inject(RITUAL_STATES) private readonly states: RitualStatesRepository,
    @Inject(ENV) private readonly env: Env,
    @Inject(PLACES) private readonly places: PlacesRepository,
  ) {}

  /** Liens et coucous de la personne : qui écarter de la carte, et où en est chaque coucou en attente. */
  private async relations(userId: string): Promise<{ excluded: Set<string>; linked: Set<string>; declined: Set<string>; relationOf: (id: string) => PinRelation }> {
    const [links, involved] = await Promise.all([this.links.listForUsers([userId]), this.encounters.listInvolving(userId)]);
    const otherOf = (a: string, b: string): string => (a === userId ? b : a);
    const linked = new Set<string>(links.map((l) => otherOf(l.userA, l.userB)));
    const declined = new Set<string>(involved.filter((e) => e.status === 'declined').map((e) => otherOf(e.fromUser, e.toUser)));
    const excluded = new Set<string>([...linked, ...declined]);
    const waved = new Set(involved.filter((e) => e.status === 'waved' && e.fromUser === userId).map((e) => e.toUser));
    const wavedYou = new Map(involved.filter((e) => e.status === 'waved' && e.toUser === userId).map((e) => [e.fromUser, e.id]));
    const relationOf = (id: string): PinRelation => {
      const encounterId = wavedYou.get(id);
      if (encounterId) return { kind: 'waved_you', encounterId };
      return waved.has(id) ? { kind: 'waved' } : { kind: 'none' };
    };
    return { excluded, linked, declined, relationOf };
  }

  /**
   * Tous les minimoas de la zone, compatibles ou non (vraie carte) : mêmes règles de visibilité (`Audience` : bloqué,
   * discret, suspendu, supprimé), jamais une personne refusée. Net (qui c'est) avec Minimoa+, ou si vous êtes liés,
   * si un coucou attend, ou si l'app la dit présentée aujourd'hui ET qu'elle est compatible et dans la zone (sinon
   * l'app ne pourrait rien rendre net qu'on ne lui a pas présenté). Flou : l'espèce et une position à ~2 km.
   */
  private async everyone(userId: string, center: GeoPoint, radiusKm: number, plus: boolean, compatible: ReadonlySet<string>, rel: Awaited<ReturnType<GetMap['relations']>>, knownRaw: string | undefined): Promise<{ everyone: MapEveryoneResult[]; everyoneTotal: number }> {
    const known = new Set((knownRaw ?? '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, KNOWN_CAP));
    const places = (await this.places.listInCells(cellsAround(center, radiusKm), EVERYONE_READ, userId)).filter(
      (p) => !rel.declined.has(p.userId) && distanceKm(center, p.home) <= radiusKm,
    );
    const consented = new Set((await this.profiles.findByIds(places.map((p) => p.userId))).filter((p) => p.locationConsentAt).map((p) => p.id));
    const visible = new Map((await this.audience.visible(userId, places.filter((p) => consented.has(p.userId)).map((p) => p.userId), 'map')).map((p) => [p.id, p]));
    const visiblePlaces = places.filter((p) => visible.has(p.userId));
    const shown = visiblePlaces.slice(0, EVERYONE_CAP);
    const now = this.clock.now();
    // Les cinq photos nettes du jour : parmi celles qui l'acceptent et dont la photo a passé le filtre.
    const sharpOk = (p: Profile) => !!p.mapPhoto && !!p.avatarPath && !!p.avatarCheckedAt && !p.selfiePendingPath;
    const sharp = new Set(mapSpotlight(userId, dayOf(now), shown.map((p) => visible.get(p.userId)!).filter(sharpOk).map((p) => p.id)));
    const pets = new Map((await this.pets.findByOwners(shown.map((p) => p.userId))).map((p) => [p.ownerId, livePet(p, now)]));
    const list = shown.map((place): MapEveryoneResult => {
      const id = place.userId;
      const r = rel.relationOf(id);
      const relation: MapEveryoneResult['relation'] = rel.linked.has(id)
        ? 'linked'
        : r.kind !== 'none'
          ? r.kind
          : known.has(id) && compatible.has(id)
            ? 'suggested'
            : 'none';
      const isSharp = sharp.has(id);
      const clear = plus || relation !== 'none' || isSharp;
      const pet = pets.get(id);
      const at = shownPosition(place.home, id);
      const profile = visible.get(id)!;
      return {
        position: clear ? at : snapToGrid(at, BLUR_GRID_METERS),
        species: pet?.species ?? null,
        compatible: compatible.has(id),
        relation,
        ...(clear && pet ? { profile, pet } : {}),
        photoOf: { id, avatarPath: profile.avatarPath },
        sharp: isSharp,
      };
    });
    return { everyone: list, everyoneTotal: visiblePlaces.length };
  }

  async execute(userId: string, query: MapQueryInput): Promise<MapResult> {
    const profile = await this.profiles.findById(userId);
    if (!profile) throw new DomainError('not_onboarded');
    const me = await this.matchmaker.seeker(profile);
    const can = entitlements(me.plus);
    const elsewhere = query.lat !== undefined && query.lng !== undefined ? { lat: query.lat, lng: query.lng } : null;
    if (elsewhere && !can.mapEverywhere) throw new DomainError('forbidden', textOf(visionText, (t) => t.errors.mapEverywherePlus));
    const base = { scope: can.mapEverywhere ? ('everywhere' as const) : ('zone' as const), discreet: profile.discreet, canChangeCity: can.changeCity };
    // Sans Minimoa+, une build « une idée » ne voit personne sur la carte : des silhouettes et un nombre (`around`).
    const silhouettes = !can.seeAround && isLean(this.env);
    const empty = silhouettes ? { around: { count: 0, blurred: [] } } : {};
    if (!me.center)
      return { ...base, ...empty, status: 'no_location', center: null, radiusKm: silhouettes ? can.matchRadiusKm : ZONE_RADIUS_KM, pins: [], beyond: { count: 0, strong: 0, blurred: [] } };

    let center = me.center;
    let radiusKm = ZONE_RADIUS_KM;
    let inside: CachedMatch[];
    let outside: CachedMatch[] = [];
    if (can.mapEverywhere) {
      if (elsewhere) {
        center = elsewhere;
        radiusKm = query.radiusKm ?? ELSEWHERE_RADIUS_KM;
        inside = await this.matchmaker.around(me, center, radiusKm, PIN_CAP * 2);
      } else {
        radiusKm = MATCH_RADIUS_KM;
        inside = await this.matchmaker.nearby(me);
      }
    } else {
      // Builds « une idée » : le rayon des présentations (10 km), en silhouettes seulement ; anciennes builds : la zone.
      if (silhouettes) radiusKm = can.matchRadiusKm;
      const all = await this.matchmaker.nearby(me);
      inside = all.filter((m) => m.distanceKm <= radiusKm);
      outside = all.filter((m) => m.distanceKm > radiusKm);
    }

    // Relu à chaque fois (Audience) : un passage en mode discret, un blocage, une suspension ou une suppression comptent tout de suite.
    // Liens et refus aussi (mêmes règles que les rencontres).
    const rel = await this.relations(userId);
    const { excluded, relationOf } = rel;
    // Vraie carte : tous les minimoas de la zone (compatibles ou non), avant d'écarter liens et refus des repères.
    const compatibleIds = new Set(inside.map((m) => m.userId));
    const everyone = query.everyone === '1' ? await this.everyone(userId, center, radiusKm, can.mapEverywhere, compatibleIds, rel, query.known) : {};
    inside = inside.filter((m) => !excluded.has(m.userId));
    outside = outside.filter((m) => !excluded.has(m.userId));
    const profiles = await this.audience.visible(userId, [...inside, ...outside].map((m) => m.userId), 'map');
    const visible = new Map(profiles.map((p) => [p.id, p]));
    const shownOutside = outside.filter((m) => visible.has(m.userId));
    /** Une silhouette par maille (~2 km), et la personne dont elle vient (pour l'espèce de son minimoa seulement). */
    const cellsOf = (list: readonly CachedMatch[]): { point: GeoPoint; userId: string }[] => {
      const cells = new Map<string, { point: GeoPoint; userId: string }>();
      for (const m of list) {
        if (cells.size >= BLUR_CAP) break;
        const cell = snapToGrid(m.shown, BLUR_GRID_METERS);
        const key = `${cell.lat},${cell.lng}`;
        if (!cells.has(key)) cells.set(key, { point: cell, userId: m.userId });
      }
      return [...cells.values()];
    };
    const blurOf = (list: readonly CachedMatch[]): GeoPoint[] => cellsOf(list).map((c) => c.point);
    const beyond = { count: shownOutside.length, strong: farSummary(shownOutside.map((m) => m.score)).strong, blurred: blurOf(shownOutside) };
    if (silhouettes) {
      const around = inside.filter((m) => visible.has(m.userId));
      const cells = cellsOf(around);
      const kinds = new Map((await this.pets.findByOwners(cells.map((c) => c.userId))).map((p) => [p.ownerId, p.species]));
      const species = cells.map((c) => kinds.get(c.userId) ?? null);
      return {
        ...base,
        status: 'ok',
        center,
        radiusKm,
        pins: [],
        around: { count: around.length, blurred: cells.map((c) => c.point), ...(species.every((x): x is Species => x !== null) ? { species } : {}) },
        beyond,
        ...everyone,
      };
    }
    const shownInside = inside.filter((m) => visible.has(m.userId)).slice(0, PIN_CAP);

    const now = this.clock.now();
    const pets = new Map((await this.pets.findByOwners(shownInside.map((m) => m.userId))).map((p) => [p.ownerId, livePet(p, now)]));
    const today = dayOf(now);
    const seen = new Map((await this.states.findMany(shownInside.map((m) => m.userId))).map((s) => [s.userId, s.lastSeenOn]));
    const pins = shownInside.flatMap((m): MapPinResult[] => {
      const p = visible.get(m.userId);
      const pet = pets.get(m.userId);
      return p && pet ? [{ profile: p, pet, match: m, relation: relationOf(m.userId), activeToday: seen.get(m.userId) === today }] : [];
    });

    return { ...base, status: 'ok', center, radiusKm, pins, beyond, ...everyone };
  }
}
