import { SEANCE_EPOCH } from './daily';
/**
 * La série sobre (docs/adr/0001-plans.md, C1 bis) : un jour compte quand la séance du jour est faite (5 réponses ou
 * « je passe »). Un jour manqué ne casse rien ; après deux jours manqués de suite, la série repart de 1 à la séance
 * suivante. Rien ne le dit (aucun écran, aucune notification). Jamais dans le matching. Pur.
 */
import { addDays, daysBetween, type Day } from '../days';
import { mondayOf } from '../growth';

export interface SeanceStreak {
  current: number;
  lastDay: Day | null;
}

export const NO_SEANCE_STREAK: SeanceStreak = Object.freeze({ current: 0, lastDay: null });

/** Série après une séance faite le jour `day` : même jour, inchangée ; lendemain ou surlendemain, + 1 ; au-delà, 1. */
export function seanceStreak(prev: SeanceStreak, day: Day): SeanceStreak {
  if (prev.lastDay === null) return { current: 1, lastDay: day };
  const gap = daysBetween(prev.lastDay, day);
  if (gap <= 0) return prev;
  return { current: gap <= 2 ? prev.current + 1 : 1, lastDay: day };
}

/** Série montrée aujourd'hui : elle tient tant que la dernière séance date d'au plus deux jours ; sinon 0. */
export function seanceStreakToday(s: SeanceStreak, today: Day): number {
  if (s.lastDay === null) return 0;
  return daysBetween(s.lastDay, today) <= 2 ? s.current : 0;
}

/** Les 7 jours de la semaine de `today` (lundi → dimanche), vrai pour chaque jour où la séance a été faite. */
export function seanceWeek(doneDays: ReadonlySet<Day>, today: Day): boolean[] {
  const monday = mondayOf(today);
  return Array.from({ length: 7 }, (_, i) => doneDays.has(addDays(monday, i)));
}

/**
 * État d'un jour de séance : faite, manquée (jour passé sans séance complète), à venir (aujourd'hui pas encore faite, ou
 * plus tard), `none` (avant le compte ou avant la première séance commune : rien à faire ce jour-là).
 */
export type SeanceDayState = 'done' | 'missed' | 'future' | 'none';

/**
 * Les `count` dernières semaines, lundi → dimanche, la plus ancienne d'abord (D12). Un jour est fait s'il a toutes ses
 * réponses (« je passe » compris : `doneDays`) ; aujourd'hui, pas encore faite, reste « à venir », jamais « manquée ».
 */
export function seanceWeeks(doneDays: ReadonlySet<Day>, today: Day, count = 3, since: Day | null = null): { monday: Day; days: SeanceDayState[] }[] {
  // Avant le premier jour possible (compte créé, séance commune ouverte) : jamais « manqué ».
  const first = since && since > SEANCE_EPOCH ? since : SEANCE_EPOCH;
  const thisMonday = mondayOf(today);
  return Array.from({ length: count }, (_, w) => {
    const monday = addDays(thisMonday, -7 * (count - 1 - w));
    const days = Array.from({ length: 7 }, (_, i): SeanceDayState => {
      const day = addDays(monday, i);
      if (doneDays.has(day)) return 'done';
      if (day >= today) return 'future';
      return day < first ? 'none' : 'missed';
    });
    return { monday, days };
  });
}
