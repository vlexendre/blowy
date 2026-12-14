import { ITEMS } from '@blowy/domain';
import { describe, expect, it } from 'vitest';

import { WARDROBE_TABS, wardrobeTab } from './wardrobe';

describe('garde-robe : quatre onglets (W-GardeRobe)', () => {
  it('chaque objet a son onglet : aucun objet possédé introuvable', () => {
    for (const item of ITEMS) expect(WARDROBE_TABS).toContain(wardrobeTab(item));
  });
  it('les objets tenus vont dans « Dos »', () => {
    expect(wardrobeTab({ id: 'skate', slot: 'toy' })).toBe('dos');
    expect(wardrobeTab({ id: 'cape', slot: 'body' })).toBe('dos');
    expect(wardrobeTab({ id: 'echarpe', slot: 'body' })).toBe('cou');
  });
});
