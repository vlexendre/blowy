import { describe, expect, it } from 'vitest';

import { balanceLines, displayEm, fitDisplaySize } from './fit';
import { beat, eased, floodChanges, keyframes, maxChangesPerSecond, springAt, wobble } from './timeline';

describe('horloge du film', () => {
  it('images clés : valeur tenue avant la première et après la dernière, arrivée exacte sur chaque clé', () => {
    const keys = [
      { t: 100, v: 0 },
      { t: 300, v: 10, ease: 'linear' as const },
      { t: 600, v: 4, ease: 'spring' as const },
    ];
    expect(keyframes(0, keys, 9)).toBe(0);
    expect(keyframes(200, keys, 9)).toBe(5);
    expect(keyframes(300, keys, 9)).toBe(10);
    expect(keyframes(599.999, keys, 9)).toBeCloseTo(4, 2);
    expect(keyframes(900, keys, 9)).toBe(4);
    expect(keyframes(50, undefined, 9)).toBe(9);
  });

  it('ressort : dépasse sa cible puis s’y pose ; le segment finit pile à 1', () => {
    const peak = Math.max(...Array.from({ length: 60 }, (_, i) => springAt(i * 10, 12, 190, 1)));
    expect(peak).toBeGreaterThan(1.05);
    expect(springAt(3000, 12, 190, 1)).toBeCloseTo(1, 3);
    for (const e of ['spring', 'plush', 'snap', 'out', 'in', 'inOut', 'linear', 'hold'] as const) {
      expect(eased(e, 1, 400)).toBeCloseTo(1, 6);
      expect(eased(e, 0, 400)).toBeCloseTo(0, 6);
    }
  });

  it('impulsions : un choc s’éteint, un battement retombe avant le suivant', () => {
    expect(wobble(0)).toBe(1);
    expect(Math.abs(wobble(800))).toBeLessThan(0.01);
    expect(wobble(-5)).toBe(0);
    expect(beat(1000, 1000, 3000, 500)).toBe(1);
    expect(beat(1450, 1000, 3000, 500)).toBeLessThan(0.05);
    expect(beat(3000, 1000, 3000, 500)).toBe(0);
  });

  it('aplats : compte les changements, deux aplats de même couleur bout à bout n’en font qu’un', () => {
    const floods = [
      { from: 1000, to: 2000, color: 'a' },
      { from: 2000, to: 2500, color: 'a' },
      { from: 3000, to: 3200, color: 'b' },
    ];
    expect(floodChanges(floods)).toEqual([1000, 2500, 3000, 3200]);
    expect(maxChangesPerSecond([0, 100, 200, 300, 2000])).toBe(4);
    expect(maxChangesPerSecond([0, 1000, 2000])).toBe(1);
  });
});

describe('mots qui remplissent la largeur', () => {
  it('un mot plus long prend un corps plus petit et tient dans la largeur', () => {
    const w = 390 * 0.9;
    const fr = fitDisplaySize(['SCROLLER.'], { width: w });
    const nl = fitDisplaySize(['SCROLLEN.'], { width: w });
    expect(fr * displayEm('SCROLLER.')).toBeLessThanOrEqual(w);
    expect(nl * displayEm('SCROLLEN.')).toBeLessThanOrEqual(w);
    expect(fitDisplaySize(['ET'], { width: w, max: 120 })).toBe(120);
  });
  it('les capitales accentuées sont connues, un signe inconnu compte comme la lettre la plus large', () => {
    expect(displayEm('É')).toBeGreaterThan(0.5);
    expect(displayEm('Ж')).toBeGreaterThanOrEqual(displayEm('W'));
  });
});

describe('phrases du film sur plusieurs lignes', () => {
  it('lignes de longueurs voisines, jamais un mot seul en dernière ligne', () => {
    const words = 'Et si quelqu’un cherchait pour toi ?'.split(' ');
    const lines = balanceLines(words, 30);
    expect(lines.length).toBe(2);
    expect(lines.flat()).toEqual(words);
    expect(lines[1]!.length).toBeGreaterThan(1);
    expect(balanceLines(['Klaar?'], 30)).toEqual([['Klaar?']]);
  });
});
