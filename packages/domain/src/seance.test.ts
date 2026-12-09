import { describe, expect, it } from 'vitest';

import type { CheminCatalogue, CheminQuestion, CheminUnit } from './chemin/model';
import { NO_SEANCE_STREAK, SEANCE_EPOCH, addDays, seanceComplete, seanceDayNumber, seanceOfDay, seanceStreak, seanceStreakToday, seanceSteps, seanceWeek, seanceWeeks } from './index';

const q = (id: string, format: CheminQuestion['format'] = 'choice'): CheminQuestion => ({
  id,
  format,
  axis: 'rythme',
  direction: 1,
  minBuild: 0,
  status: 'live',
  legacyTestId: null,
  options: [
    { id: `${id}-a`, icon: '', weight: -1, tag: null, reaction: { animation: null, minBuild: 0 } },
    { id: `${id}-b`, icon: '', weight: 1, tag: null, reaction: { animation: null, minBuild: 0 } },
  ],
});
const unit = (id: string, steps: number, format: CheminQuestion['format'] = 'choice'): { unit: CheminUnit; questions: CheminQuestion[] } => {
  const questions: CheminQuestion[] = [];
  const u: CheminUnit = {
    id,
    position: 0,
    icon: '',
    minBuild: 0,
    status: 'live',
    steps: Array.from({ length: steps }, (_, s) => {
      const ids = Array.from({ length: 5 }, (_, k) => `${id}-${s}-${k}`);
      questions.push(...ids.map((x, k) => q(x, k === 0 ? format : 'choice')));
      return { id: `${id}-s${s}`, unitId: id, position: s, status: 'live' as const, questionIds: ids };
    }),
  };
  return { unit: u, questions };
};
const catalogue = (...units: ReturnType<typeof unit>[]): CheminCatalogue => ({
  units: units.map((u) => u.unit),
  questions: new Map(units.flatMap((u) => u.questions).map((x) => [x.id, x])),
});

describe('seance : la séance du jour commune (C2)', () => {
  const cat = catalogue(unit('a', 2), unit('b', 10), unit('c', 10));
  const steps = seanceSteps(cat);

  it('ordre : 1re étape de chaque univers, puis la 2e de chacun, puis la suite', () => {
    expect(steps.slice(0, 6).map((s) => s.stepId)).toEqual(['a-s0', 'b-s0', 'c-s0', 'a-s1', 'b-s1', 'c-s1']);
    expect(steps).toHaveLength(22);
  });

  it('même jour, même étape et mêmes questions dans le même ordre pour tout le monde', () => {
    const day = addDays(SEANCE_EPOCH, 40);
    expect(seanceOfDay(steps, day)).toEqual(seanceOfDay([...steps], day));
    expect(seanceOfDay(steps, day)?.questionIds).toHaveLength(5);
  });

  it('jamais deux jours de suite le même univers sur le catalogue de départ', () => {
    for (let n = 0; n < 5; n++) expect(seanceOfDay(steps, addDays(SEANCE_EPOCH, n))?.unitId).not.toBe(seanceOfDay(steps, addDays(SEANCE_EPOCH, n + 1))?.unitId);
  });

  it('couvre toutes les étapes avant de reprendre à la première', () => {
    const seen = new Set(Array.from({ length: steps.length }, (_, n) => seanceOfDay(steps, addDays(SEANCE_EPOCH, n))?.stepId));
    expect(seen.size).toBe(steps.length);
    expect(seanceOfDay(steps, addDays(SEANCE_EPOCH, steps.length))).toEqual(steps[0]);
    expect(seanceDayNumber(SEANCE_EPOCH)).toBe(0);
  });

  it('une étape avec une question d’un format non servable n’entre pas ; catalogue vide : rien', () => {
    expect(seanceSteps(catalogue(unit('x', 1, 'ranking')))).toEqual([]);
    expect(seanceOfDay([], SEANCE_EPOCH)).toBeNull();
  });

  it('faite quand chaque question a une réponse ou un « je passe »', () => {
    const ids = ['q1', 'q2'];
    expect(seanceComplete(ids, [{ questionId: 'q1', optionId: 'o' }])).toBe(false);
    expect(seanceComplete(ids, [{ questionId: 'q1', optionId: 'o' }, { questionId: 'q2', skipped: true }])).toBe(true);
    expect(seanceComplete(ids, [{ questionId: 'q1', value: 0 }, { questionId: 'q2', skipped: false }])).toBe(false);
  });
});

describe('série sobre', () => {
  it('lendemain ou surlendemain : + 1 ; au-delà : repart de 1 ; même jour : inchangée', () => {
    let s = seanceStreak(NO_SEANCE_STREAK, '2026-12-01');
    expect(s).toEqual({ current: 1, lastDay: '2026-12-01' });
    s = seanceStreak(s, '2026-12-02');
    expect(s.current).toBe(2);
    expect(seanceStreak(s, '2026-12-02')).toBe(s);
    s = seanceStreak(s, '2026-12-04');
    expect(s.current).toBe(3);
    expect(seanceStreak(s, '2026-12-07')).toEqual({ current: 1, lastDay: '2026-12-07' });
  });
  it('affichée tant que la dernière séance date de 2 jours au plus ; semaine lundi → dimanche', () => {
    const s = { current: 4, lastDay: '2026-12-08' };
    expect(seanceStreakToday(s, '2026-12-10')).toBe(4);
    expect(seanceStreakToday(s, '2026-12-11')).toBe(0);
    expect(seanceWeek(new Set(['2026-12-07', '2026-12-09']), '2026-12-09')).toEqual([true, false, true, false, false, false, false]);
  });
});

describe('seanceWeeks (D12)', () => {
  it('trois semaines, lundi → dimanche, la plus ancienne d’abord : faite, manquée, à venir (aujourd’hui pas faite : à venir)', () => {
    const w = seanceWeeks(new Set(['2026-12-08', '2026-12-22']), '2026-12-23');
    expect(w.map((x) => x.monday)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21']);
    expect(w[0]!.days).toEqual(['missed', 'done', 'missed', 'missed', 'missed', 'missed', 'missed']);
    expect(w[1]!.days.every((d) => d === 'missed')).toBe(true);
    expect(w[2]!.days).toEqual(['missed', 'done', 'future', 'future', 'future', 'future', 'future']);
  });
  it('avant le compte (ou la première séance commune) : none, jamais manqué', () => {
    const w = seanceWeeks(new Set(), '2026-12-09', 3, '2026-12-08');
    expect(w[0]!.days.every((d) => d === 'none')).toBe(true);
    expect(w[2]!.days).toEqual(['none', 'missed', 'future', 'future', 'future', 'future', 'future']);
    // Sans date de compte : la première séance commune (1er décembre 2026) borne.
    expect(seanceWeeks(new Set(), '2026-12-09')[1]!.days).toEqual(['none', 'missed', 'missed', 'missed', 'missed', 'missed', 'missed']);
  });
});
