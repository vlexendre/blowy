/**
 * Ce que tous les cas d'usage des plans partagent (docs/adr/0001-plans.md §4) : les dépôts, l'horloge, la personne qui
 * regarde (profil, Minimoa+, sa ville, sa zone, son point), la lecture d'un plan avec sa tablée et le filtre de
 * visibilité (`Audience.plansVisible`, seule source du « qui voit quoi »).
 */
import { Inject, Injectable } from '@nestjs/common';
import {
  type Day,
  type GeoPoint,
  LAUNCH_CITIES,
  type OpenCity,
  type Zone,
  dayOf,
  isActiveSeat,
  nearestOpenCity,
  openCityOfPoint,
  planCityOfZone,
  tableOf,
  zoneOfPoint,
} from '@blowy/domain';
import { OpenCities } from './open-cities';
import type { Env } from '../../../config/env';
import type { Clock } from '../../../shared/clock';
import { DomainError } from '../../../shared/errors';
import { hasPlans } from '../../../shared/plans-build';
import type { Ids } from '../../../shared/ids';
import { CLOCK, ENV, IDS, PETS, PROFILES } from '../../../shared/tokens';
import { hasPlus } from '../../me/application/plus';
import type { Profile, ProfilesRepository } from '../../me/ports';
import type { PetsRepository } from '../../pets/ports';
import { Audience } from '../../safety/application/audience';
import type { PlacesRepository as UserPlacesRepository } from '../../vision/ports';
import { PLACES as USER_PLACES } from '../../vision/tokens';
import type {
  PlacesRepository,
  PlanHellosRepository,
  PlanMessagesRepository,
  PlanPlaceRecord,
  PlanRecord,
  PlanSeatRecord,
  PlanSeatsRepository,
  PlanShowingsRepository,
  PlansRepository,
  TasteAnswersRepository,
} from '../ports';
import { PLACES, PLAN_HELLOS, PLAN_MESSAGES, PLAN_SEATS, PLAN_SHOWINGS, PLANS, TASTE_ANSWERS } from '../tokens';

/** La personne qui regarde les plans. */
export interface PlanViewer {
  profile: Profile;
  plus: boolean;
  /** Point du domicile (arrondi à ~300 m), null sans position. */
  home: GeoPoint | null;
  /** Le domicile vient-il de la position réelle (GPS) ? Faux pour une ville choisie à la main (son centre). */
  homeFromGps: boolean;
  /** Zone du domicile (quartier de la liste), null hors liste ou sans position. */
  zone: Zone | null;
  /** Sa ville (identifiant) : la ville ouverte qui couvre son domicile, sinon la ville ouverte la plus proche. */
  city: string;
  /** Sa ville : nom, département, centre et rayon. */
  cityInfo: OpenCity;
  /** Les villes ouvertes que son app sait lire (`OpenCities.forClient`). */
  cities: OpenCity[];
  /** Sa position réelle est-elle dans une ville ouverte ? (« Minimoa n’est pas encore dans ta ville. ») */
  cityOpen: boolean;
  /** Ses goûts de sortie (question → choix). */
  tastes: Record<string, string>;
}

/** Un plan, son lieu et toute sa tablée (places de tous statuts, par ordre d'arrivée). */
export interface LoadedPlan {
  plan: PlanRecord;
  place: PlanPlaceRecord;
  seats: PlanSeatRecord[];
}

@Injectable()
export class PlansCore {
  constructor(
    @Inject(PLANS) readonly plans: PlansRepository,
    @Inject(PLACES) readonly places: PlacesRepository,
    @Inject(PLAN_SEATS) readonly seats: PlanSeatsRepository,
    @Inject(PLAN_MESSAGES) readonly messages: PlanMessagesRepository,
    @Inject(PLAN_HELLOS) readonly hellos: PlanHellosRepository,
    @Inject(PLAN_SHOWINGS) readonly showings: PlanShowingsRepository,
    @Inject(TASTE_ANSWERS) readonly tastes: TasteAnswersRepository,
    @Inject(PROFILES) readonly profiles: ProfilesRepository,
    @Inject(PETS) readonly pets: PetsRepository,
    @Inject(USER_PLACES) private readonly userPlaces: UserPlacesRepository,
    @Inject(Audience) readonly audience: Audience,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IDS) readonly ids: Ids,
    @Inject(ENV) readonly env: Env,
    @Inject(OpenCities) readonly openCities: OpenCities,
  ) {}

  now(): Date {
    return this.clock.now();
  }
  stamp(): string {
    return this.clock.now().toISOString();
  }
  /** Jour de Paris (les cinq villes y sont). */
  today(): Day {
    return dayOf(this.clock.now());
  }

  /** Les routes des plans n'existent que pour les builds « Plans » (les anciennes ne les appellent pas). */
  assertPlansBuild(): void {
    if (!hasPlans(this.env.appVersions)) throw new DomainError('not_found');
  }

  async profile(userId: string): Promise<Profile> {
    const p = await this.profiles.findById(userId);
    if (!p) throw new DomainError('not_onboarded');
    return p;
  }

  async viewer(userId: string): Promise<PlanViewer> {
    const [profile, place, answers, cities] = await Promise.all([this.profile(userId), this.userPlaces.find(userId), this.tastes.listForUser(userId), this.openCities.forClient()]);
    const home = place?.home ?? null;
    const zone = home ? zoneOfPoint(home) : null;
    // La ville de sa zone si elle est ouverte, sinon celle qui couvre son domicile, sinon la plus proche.
    const byZone = cities.find((c) => c.id === planCityOfZone(zone)) ?? null;
    const cityInfo = byZone ?? openCityOfPoint(cities, home) ?? nearestOpenCity(cities, home) ?? LAUNCH_CITIES[0]!;
    return {
      profile,
      plus: hasPlus(profile, this.now()),
      home,
      homeFromGps: !!home && place?.source !== 'manual',
      zone,
      city: cityInfo.id,
      cityInfo,
      cities,
      cityOpen: !!openCityOfPoint(cities, place?.last ?? home),
      tastes: Object.fromEntries(answers.map((a) => [a.questionId, a.choice])),
    };
  }

  /** Positions (zones de domicile) des personnes de ces mailles, hors `excludeId`. */
  userPlacesIn(cells: readonly string[], limit: number, excludeId: string) {
    return this.userPlaces.listInCells(cells, limit, excludeId);
  }

  /** Plans, lieux et places en lot. Les plans dont le lieu a disparu sont écartés. */
  async loadMany(plans: readonly PlanRecord[]): Promise<LoadedPlan[]> {
    if (plans.length === 0) return [];
    const [places, seats] = await Promise.all([
      this.places.findMany([...new Set(plans.map((p) => p.placeId))]),
      this.seats.listForPlans(plans.map((p) => p.id)),
    ]);
    const placeById = new Map(places.map((p) => [p.id, p]));
    return plans.flatMap((plan) => {
      const place = placeById.get(plan.placeId);
      return place ? [{ plan, place, seats: seats.filter((s) => s.planId === plan.id) }] : [];
    });
  }

  async load(planId: string): Promise<LoadedPlan | null> {
    const plan = await this.plans.find(planId);
    if (!plan) return null;
    return (await this.loadMany([plan]))[0] ?? null;
  }

  /** Les plans que `viewer` peut voir, parmi `loaded` (ordre gardé) : `Audience.plansVisible`. */
  async visible(viewer: Pick<Profile, 'id' | 'gender' | 'reviewWorld'>, loaded: readonly LoadedPlan[]): Promise<LoadedPlan[]> {
    const ok = await this.audience.plansVisible(
      viewer,
      loaded.map((l) => ({
        id: l.plan.id,
        hostId: l.plan.hostId,
        womenOnly: l.plan.womenOnly,
        reviewWorld: l.plan.reviewWorld,
        seatedIds: tableOf(l.seats).map((s) => s.userId),
      })),
    );
    // Plan masqué après deux signalements (ADR §5) : seuls qui pose et les places actives le voient encore. Plan retiré
    // par la modération : seuls qui pose et les personnes qui y avaient une place (écran « retiré »).
    const insider = (l: LoadedPlan): boolean => l.plan.hostId === viewer.id || l.seats.some((s) => s.userId === viewer.id && s.status !== 'removed');
    return loaded.filter((l) => ok.has(l.plan.id) && (!l.plan.hiddenAt || l.plan.hostId === viewer.id || !!this.mySeat(l, viewer.id)) && (l.plan.status !== 'removed' || insider(l)));
  }

  /**
   * Un plan vu par `userId` : introuvable s'il n'existe pas ou n'existe pas pour lui (Audience). Une place encore à lui
   * (même partie) ne rend pas visible un plan que l'Audience cache.
   */
  async visibleOne(viewer: Pick<Profile, 'id' | 'gender' | 'reviewWorld'>, planId: string): Promise<LoadedPlan> {
    const loaded = await this.load(planId);
    if (!loaded) throw new DomainError('not_found');
    const [ok] = await this.visible(viewer, [loaded]);
    if (!ok) throw new DomainError('not_found');
    return ok;
  }

  /** Ma place active à ce plan (en attente ou confirmée), sinon null. */
  mySeat(loaded: LoadedPlan, userId: string): PlanSeatRecord | null {
    return loaded.seats.find((s) => s.userId === userId && isActiveSeat(s.status)) ?? null;
  }
}
