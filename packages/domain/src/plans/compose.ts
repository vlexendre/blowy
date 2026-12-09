/**
 * La mise en avant des plans par le minimoa (docs/adr/0001-plans.md §8 et C4), version du lot 1 : un score entier,
 * déterministe, qui range sans jamais exclure. Termes : proximité, urgence (un plan à une personne de sa confirmation ;
 * une personne protégée qui attend, montré d'abord aux personnes protégées), goûts de sortie ↔ plan. L'affinité entre
 * personnes (séances, soins) arrive avec le lot 2. Égalités : `unitFromSeed(viewer|plan|jour)`. Pur.
 */
import type { Day } from '../days';
import { type Gender, unitFromSeed } from '../vision';
import type { DistanceBand, MinTable, PlaceKind, SeatStatus } from './model';
import { isActiveSeat } from './model';
import { isProtected } from './safety';

export const RANK_POINTS = {
  proximity: { quartier: 10, moins_5km: 5, autour: 0 } satisfies Record<DistanceBand, number>,
  /** Plan à une personne de sa confirmation. */
  almost: 20,
  /** Une personne protégée attend, et qui regarde est protégée. */
  protectedWaiting: 20,
  /** Un goût de sortie qui va avec le plan (type de lieu, heure). */
  taste: 5,
} as const;

/** Lieux « pour un verre » (goût `envie: verre`) ; les autres vont avec `activite`. */
const DRINK_KINDS: readonly PlaceKind[] = ['bar', 'bistrot', 'cafe', 'restaurant'];
/** « Un bon plan, ça finit tôt » : début avant 20 h. */
const EARLY_START_MINUTES = 20 * 60;

export interface RankViewer {
  userId: string;
  gender: Gender;
  /** Goûts de sortie (question → choix) ; vides tant que les 5 questions ne sont pas répondues. */
  tastes: Readonly<Record<string, string>>;
}

export interface RankPlan {
  id: string;
  kind: PlaceKind;
  band: DistanceBand;
  /** Heure de début, en minutes depuis minuit, heure du lieu. */
  localStartMinutes: number;
  minTable: MinTable;
  seats: readonly { gender: Gender; status: SeatStatus }[];
}

/** Score d'un plan pour quelqu'un (plus haut = montré d'abord). */
export function planScore(viewer: RankViewer, plan: RankPlan): number {
  const active = plan.seats.filter((s) => isActiveSeat(s.status));
  let score = RANK_POINTS.proximity[plan.band];
  if (active.length === plan.minTable - 1) score += RANK_POINTS.almost;
  if (isProtected(viewer.gender) && active.filter((s) => isProtected(s.gender)).length === 1) score += RANK_POINTS.protectedWaiting;
  const drink = DRINK_KINDS.includes(plan.kind);
  if ((viewer.tastes.envie === 'verre' && drink) || (viewer.tastes.envie === 'activite' && !drink)) score += RANK_POINTS.taste;
  const early = plan.localStartMinutes < EARLY_START_MINUTES;
  if ((viewer.tastes.fin === 'tot' && early) || (viewer.tastes.fin === 'on_verra' && !early)) score += RANK_POINTS.taste;
  return score;
}

/** Tous les plans reçus, rangés pour `viewer` (aucun n'est retiré). */
export function rankPlans<P extends RankPlan>(viewer: RankViewer, plans: readonly P[], day: Day): P[] {
  return plans
    .map((p) => ({ p, score: planScore(viewer, p), tie: unitFromSeed(`${viewer.userId}|${p.id}|${day}`) }))
    .sort((a, b) => b.score - a.score || a.tie - b.tie || a.p.id.localeCompare(b.p.id))
    .map((x) => x.p);
}
