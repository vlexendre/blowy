/**
 * Souvenirs et « Le mois du quartier » (maquette §3.10 et §3.11), purs. Un souvenir : un plan qui a eu lieu, où ma
 * place était confirmée. Le mois du quartier : des chiffres agrégés de la zone, jamais une personne, montrés seulement
 * à partir de 20 plans dans le mois ; le titre du mois n'est pris que parmi les titres relus par l'équipe (`ok`).
 */
import type { Day } from '../days';
import type { PlaceKind } from './model';

/** Plans posés dans la zone sous lesquels « Le mois du quartier » n'est pas montré. */
export const RECAP_MIN_PLANS = 20;
/** Lieux « avec quelque chose à manger ». */
export const EAT_KINDS: readonly PlaceKind[] = ['restaurant', 'bistrot', 'marche'];
/** Mois montrables : jusqu'à 12 mois en arrière. */
export const RECAP_MAX_MONTHS_BACK = 12;

export type Month = string; // « 2027-03 »

export const monthOf = (day: Day): Month => day.slice(0, 7);

/** Premier et dernier jour d'un mois. */
export function monthDays(month: Month): { from: Day; to: Day } {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
}

/** Le mois précédent celui de `day`. */
export function previousMonth(day: Day): Month {
  const [y, m] = day.split('-').map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

/** Un mois fini, pas plus vieux que 12 mois. */
export function recapMonthAllowed(month: Month, today: Day): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return false;
  const current = monthOf(today);
  if (month >= current) return false;
  const [y, m] = month.split('-').map(Number) as [number, number];
  const [cy, cm] = current.split('-').map(Number) as [number, number];
  return (cy - y) * 12 + (cm - m) <= RECAP_MAX_MONTHS_BACK;
}

export interface RecapPlan {
  id: string;
  kind: PlaceKind;
  title: string;
  /** Titre relu par l'équipe (`title_review = ok`). */
  titleOk: boolean;
  /** Places confirmées. */
  table: number;
  createdAt: string;
}

export interface ZoneRecap {
  posed: number;
  /** Part (en %, arrondie vers le bas) des plans dans un lieu où l'on mange. */
  eatShare: number;
  /** Le titre relu le plus suivi (égalité : le plus ancien), ou null. */
  titleOfMonth: string | null;
}

/** Chiffres du quartier pour un mois ; null sous `RECAP_MIN_PLANS`. */
export function zoneRecap(plans: readonly RecapPlan[]): ZoneRecap | null {
  if (plans.length < RECAP_MIN_PLANS) return null;
  const eat = plans.filter((p) => EAT_KINDS.includes(p.kind)).length;
  const best = plans
    .filter((p) => p.titleOk)
    .sort((a, b) => b.table - a.table || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))[0];
  return { posed: plans.length, eatShare: Math.floor((eat * 100) / plans.length), titleOfMonth: best?.title ?? null };
}
