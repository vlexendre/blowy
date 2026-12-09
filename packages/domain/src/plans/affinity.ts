/**
 * Affinité entre deux personnes (docs/adr/0001-plans.md, C4), pure et symétrique : réponses aux séances communes des
 * 30 derniers jours (0 à 60) et traits de soin (0 à 40). Ni genre, ni âge, ni position, ni série : rien d'autre n'entre.
 */
import { type Day, addDays } from '../days';
import { CARE_TRAITS, type CareStyle } from './care-style';

export const AFFINITY_ANSWER_DAYS = 30;
export const AFFINITY_ANSWER_POINTS = 60;
/** Sous ce nombre de questions communes, la part des réponses est neutre. */
export const AFFINITY_MIN_SHARED = 5;
export const AFFINITY_NEUTRAL_ANSWERS = 30;
export const AFFINITY_CARE_SAME = 10;
export const AFFINITY_CARE_UNKNOWN = 5;
/** Deux positions de curseur à 20 ou moins se rejoignent (même règle que la vision). */
export const AFFINITY_SLIDER_SPAN = 20;

/** Une réponse à une séance commune (le jour et la question disent quelle séance). */
export interface AffinityAnswer {
  day: Day;
  questionId: string;
  optionId: string | null;
  value: number | null;
  skipped: boolean;
}

export interface AffinityProfile {
  answers: readonly AffinityAnswer[];
  care: CareStyle;
}

export interface PairAffinity {
  score: number;
  /** Questions répondues par les deux (hors « je passe »), et accords. */
  answers: { shared: number; agreed: number };
  /** Traits de soin identiques (connus des deux). */
  care: (keyof CareStyle)[];
}

/** Deux réponses à la même question se rejoignent : même option, ou curseurs proches. */
export function answersMatch(a: Pick<AffinityAnswer, 'optionId' | 'value'>, b: Pick<AffinityAnswer, 'optionId' | 'value'>): boolean {
  if (a.optionId !== null || b.optionId !== null) return a.optionId !== null && a.optionId === b.optionId;
  return a.value !== null && b.value !== null && Math.abs(a.value - b.value) <= AFFINITY_SLIDER_SPAN;
}

const keyOf = (a: Pick<AffinityAnswer, 'day' | 'questionId'>): string => `${a.day}|${a.questionId}`;

export function pairAffinity(a: AffinityProfile, b: AffinityProfile, today: Day): PairAffinity {
  const from = addDays(today, -(AFFINITY_ANSWER_DAYS - 1));
  const usable = (x: AffinityAnswer): boolean => !x.skipped && x.day >= from && x.day <= today;
  const theirs = new Map(b.answers.filter(usable).map((x) => [keyOf(x), x]));
  let shared = 0;
  let agreed = 0;
  for (const mine of a.answers.filter(usable)) {
    const other = theirs.get(keyOf(mine));
    if (!other) continue;
    shared += 1;
    if (answersMatch(mine, other)) agreed += 1;
  }
  const answerPart = shared < AFFINITY_MIN_SHARED ? AFFINITY_NEUTRAL_ANSWERS : Math.round((AFFINITY_ANSWER_POINTS * agreed) / shared);
  const care: (keyof CareStyle)[] = [];
  let carePart = 0;
  for (const t of CARE_TRAITS) {
    const x = a.care[t];
    const y = b.care[t];
    if (x === null || y === null) carePart += AFFINITY_CARE_UNKNOWN;
    else if (x === y) {
      carePart += AFFINITY_CARE_SAME;
      care.push(t);
    }
  }
  return { score: answerPart + carePart, answers: { shared, agreed }, care };
}

/** Accord du jour : sur mes réponses du jour (hors « je passe »), combien une personne au moins de la tablée partage. */
export function todayAgreement(mine: readonly AffinityAnswer[], others: readonly (readonly AffinityAnswer[])[], day: Day): { agreed: number; answered: number } {
  const today = mine.filter((x) => x.day === day && !x.skipped);
  const agreed = today.filter((m) => others.some((o) => o.some((x) => x.day === day && !x.skipped && x.questionId === m.questionId && answersMatch(m, x)))).length;
  return { agreed, answered: today.length };
}
