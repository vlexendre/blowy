import { describe, expect, it } from 'vitest';

import { movedAxes, ZERO_CONFIDENCES } from './index';

describe('bilan : axes qui ont bougé', () => {
  it('seulement ceux qui ont monté, les plus nets d’abord, trois au plus', () => {
    const after = { foyer: 40, ancrage: 10, elan: 0, rythme: 62, cap: 38 };
    expect(movedAxes(ZERO_CONFIDENCES, after)).toEqual(['rythme', 'foyer', 'cap']);
    expect(movedAxes(after, after)).toEqual([]);
  });
});
