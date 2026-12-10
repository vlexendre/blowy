import { describe, expect, it } from 'vitest';

import {
  distanceBand,
  profilGauges,
  reactionFor,
} from './logic';

const r = (text: string) => ({ text, animation: null });
const session = {
  id: '00000000-0000-4000-8000-000000000001',
  questions: [
    { id: 'q1', options: [{ id: 'a', label: 'A', icon: '🍝', reaction: r('Miam') }, { id: 'b', label: 'B', icon: '🪩', reaction: r('Oh') }], slider: null },
    { id: 'q2', options: [{ id: 'a', label: 'Calme', icon: '', reaction: r('bas') }, { id: 'b', label: 'Fête', icon: '', reaction: r('haut') }], slider: { min: 0 as const, max: 100 as const, start: 50, reactions: { low: r('bas'), mid: r('milieu'), high: r('haut') } } },
    { id: 'q3', options: [{ id: 'a', label: 'X', icon: '', reaction: r('x') }, { id: 'b', label: 'Y', icon: '', reaction: r('y') }], slider: null },
  ],
};

describe('séance', () => {
  it('la réaction du curseur suit le bout ou le milieu', () => {
    const q2 = session.questions[1]!;
    expect(reactionFor(q2, { value: 10 })?.text).toBe('bas');
    expect(reactionFor(q2, { value: 50 })?.text).toBe('milieu');
    expect(reactionFor(q2, { value: 90 })?.text).toBe('haut');
    expect(reactionFor(session.questions[0]!, { optionId: 'b' })?.text).toBe('Oh');
    expect(reactionFor(session.questions[0]!, undefined)).toBeNull();
  });
});

describe('distanceBand', () => {
  const paris = { latitude: 48.8566, longitude: 2.3522 };
  it('dit la distance à gros grains, jamais au mètre', () => {
    expect(distanceBand(paris, { latitude: 48.86, longitude: 2.36 })).toBe('neighborhood');
    expect(distanceBand(paris, { latitude: 48.88, longitude: 2.39 })).toBe('near');
    expect(distanceBand(paris, { latitude: 48.95, longitude: 2.5 })).toBe('around');
  });
});

describe('profilGauges', () => {
  it('met les jauges floues à la fin', () => {
    const g = (axis: string, confidence: number) => ({ axis, name: axis, about: '', lowLabel: '', highLabel: '', value: 10, confidence, side: 'center', line: '' });
    const out = profilGauges({ gauges: [g('foyer', 10), g('cap', 70), g('elan', 40)] as never });
    expect(out.map((x) => [x.axis, x.foggy])).toEqual([
      ['cap', false],
      ['elan', false],
      ['foyer', true],
    ]);
  });
});
