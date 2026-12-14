import { describe, expect, it } from 'vitest';

import { MEDAL, layoutMedals } from './layout';

const R = 150;
const dist = (a: { dx: number; dy: number }, b: { dx: number; dy: number }) => Math.hypot(a.dx - b.dx, a.dy - b.dy);

describe('W-Carte : médaillons dans le cercle', () => {
  it('six médaillons sur la même maille : aucun chevauchement, aucun sur « Toi », tous dans le cercle', () => {
    const out = layoutMedals(Array.from({ length: 6 }, (_, i) => ({ key: i, dx: 20, dy: -10 })), R);
    for (let i = 0; i < out.length; i++) {
      const a = out[i]!;
      expect(Math.hypot(a.dx, a.dy)).toBeGreaterThanOrEqual(90);
      expect(Math.hypot(a.dx, a.dy) + MEDAL / 2).toBeLessThanOrEqual(R + 1);
      for (let j = i + 1; j < out.length; j++) expect(dist(a, out[j]!)).toBeGreaterThanOrEqual(MEDAL);
    }
  });

  it('sept médaillons en grappe, comme la carte de Minimoa+ : aucun chevauchement, « Toi » dégagé', () => {
    const seeds = [{ dx: -60, dy: -80 }, { dx: -70, dy: -60 }, { dx: -80, dy: -40 }, { dx: 40, dy: -20 }, { dx: 10, dy: 40 }, { dx: -30, dy: 30 }, { dx: -65, dy: -70 }];
    const out = layoutMedals(seeds, R);
    for (let i = 0; i < out.length; i++) {
      expect(Math.hypot(out[i]!.dx, out[i]!.dy)).toBeGreaterThanOrEqual(95);
      for (let j = i + 1; j < out.length; j++) expect(dist(out[i]!, out[j]!)).toBeGreaterThanOrEqual(MEDAL);
    }
  });

  it('aucun médaillon sur l’étiquette « Toi » (sous le centre)', () => {
    const [below] = layoutMedals([{ dx: 0, dy: 30 }], R);
    expect(below!.dy).toBeGreaterThanOrEqual(R - MEDAL / 2 - 1);
  });

  it('garde la direction de chaque maille quand il y a la place', () => {
    const [east, west] = layoutMedals([{ dx: 100, dy: 0 }, { dx: -100, dy: 0 }], R);
    expect(east!.dx).toBeGreaterThan(0);
    expect(west!.dx).toBeLessThan(0);
  });
});
