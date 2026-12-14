import { describe, expect, it } from 'vitest';

import { EMPTY_VISION, portraitOf } from './index';

const reading = (value: number, confidence: number) => ({ value, confidence });

describe('portrait (W-A4)', () => {
  it('seuls les axes nets, au plus trois, dans l’ordre fixe ; les flous à part', () => {
    const p = portraitOf({ foyer: reading(70, 60), ancrage: reading(-80, 50), elan: reading(55, 30), rythme: reading(-90, 70), cap: reading(10, 90) });
    expect(p.parts).toEqual([
      { axis: 'ancrage', pole: 'low' },
      { axis: 'foyer', pole: 'high' },
      { axis: 'elan', pole: 'high' },
    ]);
    // `rythme` est net mais au-delà de trois : il n'est pas « flou ».
    expect(p.vague).toEqual(['cap']);
  });
  it('penchant ou confiance trop faibles : flou ; aucun axe net', () => {
    const p = portraitOf({ foyer: reading(49, 90), ancrage: reading(90, 24), elan: reading(0, 0), rythme: reading(-30, 80), cap: reading(-60, 10) });
    expect(p.parts).toEqual([]);
    expect(portraitOf(EMPTY_VISION).vague).toHaveLength(5);
  });
});
