/**
 * La séance du jour commune (docs/adr/0001-plans.md, Correction C2) : la même étape, les mêmes 5 questions, dans le
 * même ordre, pour tout le monde. Source : le catalogue du chemin (étapes en ligne de 5 questions servables en choix ou
 * en curseur). Pur : ni horloge ni aléa, le jour est un paramètre.
 */
import { addDays, daysBetween, type Day } from '../days';
import type { CheminCatalogue, CheminFormat } from '../chemin/model';

/** Premier jour de la séance commune ; ne bouge jamais (les jours suivants se comptent depuis lui). */
export const SEANCE_EPOCH: Day = '2026-12-01';
/** Une séance : 5 questions. */
export const SEANCE_SIZE = 5;
/** Formats qu'une séance commune sert (toutes les apps « Plans » savent les afficher). */
export const SEANCE_FORMATS: readonly CheminFormat[] = ['choice', 'slider'];
/** Réponses gardées 90 jours (le profil de vision ne garde que des moyennes par axe). */
export const SEANCE_ANSWERS_KEEP_DAYS = 90;

/** Une étape servable comme séance du jour. */
export interface SeanceStep {
  stepId: string;
  unitId: string;
  questionIds: readonly string[];
}

/** Rang du jour depuis `SEANCE_EPOCH` (0 le premier jour ; négatif avant). */
export const seanceDayNumber = (day: Day): number => daysBetween(SEANCE_EPOCH, day);

/**
 * Les étapes servables, dans l'ordre des jours : la 1re étape de chaque univers (dans l'ordre du catalogue), puis la
 * 2e de chacun, etc. On change donc d'univers chaque jour. Une étape n'entre que si elle a exactement 5 questions en
 * ligne servables en choix ou en curseur ; ses questions gardent leur ordre.
 */
export function seanceSteps(catalogue: CheminCatalogue): SeanceStep[] {
  const servable = (id: string): boolean => {
    const q = catalogue.questions.get(id);
    return !!q && SEANCE_FORMATS.includes(q.format);
  };
  const perUnit = catalogue.units.map((u, unitRank) => ({
    unitRank,
    steps: u.steps
      .filter((s) => s.questionIds.length === SEANCE_SIZE && s.questionIds.every(servable))
      .map((s) => ({ stepId: s.id, unitId: u.id, questionIds: [...s.questionIds] })),
  }));
  const out: SeanceStep[] = [];
  const deepest = Math.max(0, ...perUnit.map((u) => u.steps.length));
  for (let rank = 0; rank < deepest; rank++) for (const u of perUnit) if (u.steps[rank]) out.push(u.steps[rank] as SeanceStep);
  return out;
}

/** La séance d'un jour : `steps[dayNumber mod steps.length]` ; null si le catalogue n'a aucune étape servable. */
export function seanceOfDay(steps: readonly SeanceStep[], day: Day): SeanceStep | null {
  if (steps.length === 0) return null;
  const n = seanceDayNumber(day);
  return steps[((n % steps.length) + steps.length) % steps.length] ?? null;
}

/** Une réponse à une question de la séance : un choix, une position de curseur, ou « je passe ». */
export interface SeanceAnswerInput {
  questionId: string;
  optionId?: string | null;
  value?: number | null;
  skipped?: boolean;
}

/**
 * La séance est faite quand chacune des questions a une réponse ou un « je passe ». Une question passée ne compte
 * pour rien (aucun signal, aucune phrase).
 */
export const seanceComplete = (questionIds: readonly string[], answers: readonly SeanceAnswerInput[]): boolean =>
  questionIds.every((id) => answers.some((a) => a.questionId === id && (a.skipped === true || a.optionId != null || a.value != null)));

/** Jour le plus ancien dont on garde les réponses, vu `today`. */
export const seanceAnswersKeptFrom = (today: Day): Day => addDays(today, -SEANCE_ANSWERS_KEEP_DAYS);

// ── « Aujourd’hui à Paris » (ADR C6, lot 2) ──────────────────────────────────
/** Réponses (hors « je passe ») d'une question dans une ville sous lesquelles rien n'est dit. */
export const SEANCE_CITY_MIN_ANSWERS = 50;
/** Personnes ayant répondu pareil sous lesquelles rien n'est dit (jamais un petit nombre). */
export const SEANCE_CITY_MIN_SAME = 10;

/** Part réelle (en %, arrondie vers le bas : jamais gonflée) de `same` sur `total`, ou null sous les seuils. */
export function seanceCityShare(total: number, same: number): number | null {
  if (total < SEANCE_CITY_MIN_ANSWERS || same < SEANCE_CITY_MIN_SAME || same > total) return null;
  return Math.floor((same * 100) / total);
}
