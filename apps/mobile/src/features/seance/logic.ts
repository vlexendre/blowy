/** La séance du jour commune, ce qui se calcule sans réseau (pur). */
import type { DailySeance, SeanceAnswersBody } from '@blowy/contract';

import type { AnswerPick, SeanceProgress } from '../chemin/logic';

/** Les réponses du jour, toutes les questions : répondues, ou passées (`skipped`). */
export function dailyAnswersBody(seance: Pick<DailySeance, 'day'> & { questions: readonly { id: string }[] }, p: Pick<SeanceProgress, 'answers'>): SeanceAnswersBody {
  return {
    day: seance.day,
    answers: seance.questions.map((q) => {
      const a: AnswerPick | undefined = p.answers[q.id];
      if (!a) return { questionId: q.id, skipped: true };
      return 'optionId' in a ? { questionId: q.id, optionId: a.optionId } : { questionId: q.id, value: Math.max(0, Math.min(100, Math.round(a.value))) };
    }),
  };
}

/** « Je passe » : la question est passée pour de bon (elle ne compte pour rien) ; on va à la suivante. */
export function passQuestion(p: SeanceProgress, id: string): SeanceProgress {
  return { ...p, queue: p.queue.filter((x) => x !== id), skipped: p.skipped.includes(id) ? p.skipped : [...p.skipped, id] };
}

/** Questions traitées (répondues ou passées), pour la barre « 2/5 ». */
export const handledCount = (p: SeanceProgress): number => Object.keys(p.answers).length + p.skipped.filter((id) => !(id in p.answers)).length;
