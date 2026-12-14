import { describe, expect, it } from 'vitest';

import { impactsBefore, kick, KICK_MS, MAX_FLYING_STARS, STARS_MAX_MS, STARS_MIN_MS, starsTimeline, totalAfter } from './stars';

describe('film des étoiles (W-B5b)', () => {
  it('dure entre 2,5 et 3,5 s, une étoile par réponse (12 au plus), impacts dans l’ordre', () => {
    for (const n of [0, 1, 5, 12, 40]) {
      const t = starsTimeline(n);
      expect(t.end).toBeGreaterThanOrEqual(STARS_MIN_MS);
      expect(t.end).toBeLessThanOrEqual(STARS_MAX_MS);
      expect(t.impacts).toHaveLength(Math.min(n, MAX_FLYING_STARS));
      expect([...t.impacts].sort((a, b) => a - b)).toEqual(t.impacts);
      expect(t.slam.start).toBeGreaterThan(t.impacts.at(-1) ?? 0);
    }
  });
  it('le total roule d’un cran par impact et finit sur la vraie valeur', () => {
    const t = starsTimeline(5);
    expect(totalAfter(impactsBefore(0, t.impacts), 5, 240, 255)).toBe(240);
    expect(totalAfter(impactsBefore(t.impacts[0]!, t.impacts), 5, 240, 255)).toBe(243);
    expect(totalAfter(impactsBefore(t.end, t.impacts), 5, 240, 255)).toBe(255);
    expect(totalAfter(12, 12, 0, 36)).toBe(36);
  });
  it('au repos, plus rien ne bouge : chaque rebond s’annule avant la fin, la pastille s’allume avant son départ', () => {
    for (const n of [1, 5, 12]) {
      const t = starsTimeline(n);
      expect(kick(t.end, t.impacts.at(-1)!)).toBe(0);
      expect(kick(t.end, t.gauges.end)).toBe(0);
      expect(t.finale.end + KICK_MS).toBeLessThanOrEqual(t.end);
      t.pills.forEach((p, i) => expect(p).toBeLessThan(t.starStarts[i]!));
    }
    expect(kick(100, 100)).toBe(1);
  });
});
