import { describe, expect, it } from 'vitest';

import { EMPTY_VISION, STARS_PER_ANSWER, STARS_PER_CARE, VISION_TEST, axisConfidences, sharperAxes, starsForAnswers, starsForCare, testSignals, visionProfile, visionSharpness } from './index';

describe('étoiles', () => {
  it('+3 par réponse, rien pour zéro', () => {
    expect(STARS_PER_ANSWER).toBe(3);
    expect(starsForAnswers(5)).toBe(15);
    expect(starsForAnswers(0)).toBe(0);
  });
  it('+10 par geste de soin accepté, une fois par geste et par jour', () => {
    expect(STARS_PER_CARE).toBe(10);
    expect(starsForCare('feed', 0)).toBe(10);
    expect(starsForCare('feed', 1)).toBe(0);
  });
});

describe('netteté de la vision', () => {
  it('moyenne arrondie des confiances des cinq axes', () => {
    expect(visionSharpness(EMPTY_VISION)).toBe(0);
    expect(visionSharpness({ foyer: 10, ancrage: 20, elan: 30, rythme: 40, cap: 51 })).toBe(30);
  });
  it('le test complet rend la vision plus nette, axe par axe', () => {
    const now = new Date('2026-12-13T10:00:00Z');
    const answers = VISION_TEST.map((q) => ({ questionId: q.id, choice: 0 as const }));
    const before = axisConfidences(EMPTY_VISION);
    const after = axisConfidences(visionProfile(testSignals(answers, now.toISOString()), now));
    expect(sharperAxes(before, after).length).toBeGreaterThan(0);
    expect(visionSharpness(after)).toBeGreaterThan(0);
  });
});

describe('registre des gains', () => {
  it('reprise : un soin par geste et par jour, réponses non passées, le test actuel ; mêmes clés que les gains du moment', async () => {
    const { historyGrants, careGrant, seanceGrants, starKeys } = await import('./index');
    const grants = historyGrants({
      care: [
        { action: 'feed', day: '2026-12-01' },
        { action: 'feed', day: '2026-12-01' },
        { action: 'nap', day: '2026-12-01' },
      ],
      seance: [
        { day: '2026-12-02', questionId: 'q1', skipped: false },
        { day: '2026-12-02', questionId: 'q2', skipped: true },
      ],
      test: { passage: '2026-11-30T10:00:00+00:00', questionIds: ['a', 'b'] },
    });
    expect(grants.reduce((n, g) => n + g.stars, 0)).toBe(10 + 10 + 3 + 3 + 3);
    expect(grants.map((g) => g.key)).toContain(careGrant('feed', '2026-12-01').key);
    expect(grants.map((g) => g.key)).toContain(seanceGrants('2026-12-02', ['q1'])[0]!.key);
    expect(starKeys.test('2026-11-30T10:00:00+00:00', 'a')).toBe(starKeys.test('2026-11-30T10:00:00.000Z', 'a'));
  });
});
