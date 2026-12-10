/**
 * Chiffres des plans pour l'équipe (ADR 0001 §11) : par ville et par semaine (lundi), agrégés, jamais une personne.
 * Taux de confirmation : part des plans finis (statut terminal) qui ont été confirmés ; un plan en cours ne compte pas
 * encore. Pur.
 */
import { type Day, addDays } from '../days';
import { type PlanEndReason, type PlanStatus, isPlanTerminal } from './model';

export interface StatsPlan {
  localDay: Day;
  city: string;
  status: PlanStatus;
  endReason: PlanEndReason | null;
  confirmedAt: string | null;
  tookPlace: boolean | null;
}

export interface PlanStatsRow {
  week: Day;
  city: string;
  posed: number;
  confirmed: number;
  confirmationRate: number | null;
  tookPlace: number;
  cancelled: number;
  notEnough: number;
  removed: number;
}

/** Lundi de la semaine d'un jour. */
export function mondayOfDay(day: Day): Day {
  const dow = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(day, -dow);
}

const empty = (week: Day, city: string): PlanStatsRow & { finished: number; finishedConfirmed: number } => ({
  week, city, posed: 0, confirmed: 0, confirmationRate: null, tookPlace: 0, cancelled: 0, notEnough: 0, removed: 0, finished: 0, finishedConfirmed: 0,
});

function add(r: ReturnType<typeof empty>, p: StatsPlan): void {
  r.posed += 1;
  if (p.confirmedAt) r.confirmed += 1;
  if (isPlanTerminal(p.status) && p.status !== 'removed') {
    r.finished += 1;
    if (p.confirmedAt) r.finishedConfirmed += 1;
  }
  if (p.tookPlace === true) r.tookPlace += 1;
  if (p.endReason === 'host_cancelled' || p.endReason === 'host_gone' || p.endReason === 'table_dropped') r.cancelled += 1;
  if (p.endReason === 'not_enough') r.notEnough += 1;
  if (p.status === 'removed') r.removed += 1;
}

const finish = (r: ReturnType<typeof empty>): PlanStatsRow => {
  const { finished, finishedConfirmed, ...row } = r;
  return { ...row, confirmationRate: finished > 0 ? finishedConfirmed / finished : null };
};

/** Lignes par semaine (de la plus récente à la plus ancienne) puis par ville, et le total. */
export function planStats(plans: readonly StatsPlan[]): { rows: PlanStatsRow[]; totals: Omit<PlanStatsRow, 'week' | 'city'> } {
  const by = new Map<string, ReturnType<typeof empty>>();
  const total = empty('', '');
  for (const p of plans) {
    const week = mondayOfDay(p.localDay);
    const key = `${week}|${p.city}`;
    const row = by.get(key) ?? empty(week, p.city);
    add(row, p);
    add(total, p);
    by.set(key, row);
  }
  const rows = [...by.values()].map(finish).sort((a, b) => b.week.localeCompare(a.week) || a.city.localeCompare(b.city));
  const { week: _w, city: _c, ...totals } = finish(total);
  void _w;
  void _c;
  return { rows, totals };
}

/** Premier lundi de la fenêtre de `weeks` semaines qui finit la semaine de `today`. */
export const statsFrom = (today: Day, weeks: number): Day => addDays(mondayOfDay(today), -7 * (weeks - 1));
