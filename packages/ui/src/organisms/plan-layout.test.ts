import { describe, expect, it } from 'vitest';

import { layoutPins, PIN_H, PIN_W } from './plan-layout';

describe('layoutPins', () => {
  it('cinq plans au même coin : aucune étiquette n’en chevauche une autre, toutes dans le cadre', () => {
    const box = { minX: 98, maxX: 292, minY: 124, maxY: 392 };
    const out = layoutPins([{ x: 190, y: 250 }, { x: 200, y: 260 }, { x: 185, y: 240 }, { x: 195, y: 300 }, { x: 180, y: 150 }], box);
    expect(out.every((p) => p !== null)).toBe(true);
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!;
        const b = out[j]!;
        expect(Math.abs(a.x - b.x) >= PIN_W || Math.abs(a.y - b.y) >= PIN_H, `${i}-${j} ${JSON.stringify([a, b])}`).toBe(true);
      }
    for (const p of out) {
      if (!p) continue;
      expect(p.x).toBeGreaterThanOrEqual(box.minX);
      expect(p.y).toBeLessThanOrEqual(box.maxY);
    }
  });
});

describe('layoutPins, trop de plans', () => {
  it('plus de plans que de places : les derniers ne sont pas posés (jamais de chevauchement)', () => {
  const out = layoutPins(Array.from({ length: 12 }, () => ({ x: 200, y: 250 })), { minX: 98, maxX: 292, minY: 124, maxY: 392 });
  expect(out.filter((p) => p === null).length).toBeGreaterThan(0);
});
});
