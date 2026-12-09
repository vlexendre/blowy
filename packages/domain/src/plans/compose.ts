/**
 * La mise en avant des plans par le minimoa (docs/adr/0001-plans.md §8 et C4) : un score entier, déterministe, qui
 * range sans jamais exclure. Termes : goûts de sortie ↔ plan (0 à 25), tablée (moyenne de `pairAffinity` avec les places
 * actives × 0,4 : 0 à 40), proximité, urgence (un plan à une personne de sa confirmation ; une personne protégée qui
 * attend, montré d'abord aux personnes protégées). Égalités : `unitFromSeed(viewer|plan|jour)`. Pur. La série n'entre
 * nulle part.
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
  /** Chacun des 5 goûts de sortie qui va avec le plan (type de lieu, heure, ce qui manque à la tablée, qui pose). */
  taste: 5,
  /** Part de l'affinité moyenne avec la tablée (0 à 100) : 0 à 40 points. */
  tableShare: 0.4,
} as const;

/** Lieux « pour un verre » (goût `envie: verre`). */
export const DRINK_KINDS: readonly PlaceKind[] = ['bar', 'bistrot', 'cafe'];
/** Lieux « pour faire un truc » (goût `envie: activite`). Un restaurant n'est ni l'un ni l'autre : aucun goût ne s'y accorde. */
export const ACTIVITY_KINDS: readonly PlaceKind[] = ['cafe_jeux', 'cinema', 'musee', 'marche', 'parc', 'place', 'balade'];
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
  seats: readonly { gender: Gender; status: SeatStatus; host?: boolean; tastes?: Readonly<Record<string, string>> }[];
  /** Affinité moyenne (0 à 100) de qui regarde avec les places actives (`pairAffinity`) ; absente : 0 point. */
  tableAffinity?: number;
}

/** Les goûts de sortie qui vont avec le plan (au plus 5, un par question). */
export type TasteMatch = 'envie' | 'fin' | 'table' | 'quartier' | 'curiosite';

export interface PlanTerms {
  taste: number;
  tastes: TasteMatch[];
  table: number;
  proximity: number;
  almost: number;
  protectedWaiting: number;
}

/** Les termes du score, un par un (le « pourquoi » dit celui qui pèse le plus). */
export function planTerms(viewer: RankViewer, plan: RankPlan): PlanTerms {
  const active = plan.seats.filter((s) => isActiveSeat(s.status));
  const t = viewer.tastes;
  const tastes: TasteMatch[] = [];
  if ((t.envie === 'verre' && DRINK_KINDS.includes(plan.kind)) || (t.envie === 'activite' && ACTIVITY_KINDS.includes(plan.kind))) tastes.push('envie');
  const early = plan.localStartMinutes < EARLY_START_MINUTES;
  if ((t.fin === 'tot' && early) || (t.fin === 'on_verra' && !early)) tastes.push('fin');
  // Ce qui manque à la tablée : qui lance les sujets là où tout le monde écoute, et l'inverse.
  const seated = active.filter((s) => s.tastes?.table);
  if (seated.length > 0) {
    const launchers = seated.filter((s) => s.tastes?.table === 'lance').length;
    if ((t.table === 'lance' && launchers === 0) || (t.table === 'ecoute' && launchers > 0)) tastes.push('table');
  }
  const host = active.find((s) => s.host);
  if (host?.tastes) {
    if ((t.quartier === 'arrive' && host.tastes.quartier === 'par_coeur') || (t.quartier === 'par_coeur' && host.tastes.quartier === 'arrive')) tastes.push('quartier');
    if (t.curiosite && host.tastes.curiosite === t.curiosite) tastes.push('curiosite');
  }
  return {
    taste: tastes.length * RANK_POINTS.taste,
    tastes,
    table: Math.round(Math.max(0, Math.min(100, plan.tableAffinity ?? 0)) * RANK_POINTS.tableShare),
    proximity: RANK_POINTS.proximity[plan.band],
    almost: active.length === plan.minTable - 1 ? RANK_POINTS.almost : 0,
    protectedWaiting: isProtected(viewer.gender) && active.filter((s) => isProtected(s.gender)).length === 1 ? RANK_POINTS.protectedWaiting : 0,
  };
}

/** Score d'un plan pour quelqu'un (plus haut = montré d'abord). */
export function planScore(viewer: RankViewer, plan: RankPlan): number {
  const t = planTerms(viewer, plan);
  return t.taste + t.table + t.proximity + t.almost + t.protectedWaiting;
}

/** Tous les plans reçus, rangés pour `viewer` (aucun n'est retiré). */
export function rankPlans<P extends RankPlan>(viewer: RankViewer, plans: readonly P[], day: Day): P[] {
  return plans
    .map((p) => ({ p, score: planScore(viewer, p), tie: unitFromSeed(`${viewer.userId}|${p.id}|${day}`) }))
    .sort((a, b) => b.score - a.score || a.tie - b.tie || a.p.id.localeCompare(b.p.id))
    .map((x) => x.p);
}
