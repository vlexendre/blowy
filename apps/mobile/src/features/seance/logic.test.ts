import { describe, expect, it } from 'vitest';

import { answerQuestion, currentQuestionId, seanceDone, startSeance } from '../chemin/logic';
import { dailyAnswersBody, handledCount, passQuestion } from './logic';

const seance = { day: '2026-12-09', questions: [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }] };

describe('séance du jour commune', () => {
  it('« Je passe » : la question ne revient pas et compte comme traitée', () => {
    let p = startSeance(seance);
    p = passQuestion(p, 'q1');
    expect(currentQuestionId(p)).toBe('q2');
    expect(handledCount(p)).toBe(1);
    p = answerQuestion(p, 'q2', { value: 72.6 });
    p = passQuestion(p, 'q3');
    expect(seanceDone(p)).toBe(true);
    expect(handledCount(p)).toBe(3);
  });
  it('envoie les 5 questions dans l’ordre : réponses, curseur arrondi, et les passées', () => {
    let p = startSeance(seance);
    p = answerQuestion(p, 'q3', { optionId: 'b' });
    p = answerQuestion(p, 'q2', { value: 72.6 });
    expect(dailyAnswersBody(seance, p)).toEqual({
      day: '2026-12-09',
      answers: [{ questionId: 'q1', skipped: true }, { questionId: 'q2', value: 73 }, { questionId: 'q3', optionId: 'b' }],
    });
  });
});
