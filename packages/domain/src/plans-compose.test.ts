import { describe, expect, it } from 'vitest';

import { type RankPlan, planCityOfZone, planScore, rankPlans } from './index';

const plan = (id: string, over: Partial<RankPlan> = {}): RankPlan => ({
  id,
  kind: 'bar',
  band: 'autour',
  localStartMinutes: 20 * 60 + 30,
  minTable: 2,
  seats: [{ gender: 'homme', status: 'pending' }],
  ...over,
});

describe('rankPlans : la mise en avant du lot 1', () => {
  const viewer = { userId: 'u', gender: 'homme' as const, tastes: {} };
  it('rend tous les plans reçus, sans en retirer', () => {
    const plans = [plan('a'), plan('b', { band: 'quartier' }), plan('c', { seats: [] })];
    expect(rankPlans(viewer, plans, '2026-12-10').map((p) => p.id).sort()).toEqual(['a', 'b', 'c']);
  });
  it('proximité, puis un plan à une personne de sa confirmation passe devant', () => {
    expect(rankPlans(viewer, [plan('loin'), plan('pres', { band: 'quartier' })], '2026-12-10')[0]?.id).toBe('pres');
    const almost = plan('almost', { minTable: 3, seats: [{ gender: 'homme', status: 'pending' }, { gender: 'homme', status: 'pending' }] });
    expect(planScore(viewer, almost)).toBeGreaterThan(planScore(viewer, plan('x', { minTable: 3 })));
  });
  it('une personne protégée qui attend : montré d’abord aux personnes protégées', () => {
    const waiting = plan('w', { minTable: 3, seats: [{ gender: 'homme', status: 'pending' }, { gender: 'femme', status: 'pending' }] });
    expect(planScore({ ...viewer, gender: 'femme' }, waiting)).toBeGreaterThan(planScore(viewer, waiting));
  });
  it('déterministe : même entrée, même ordre', () => {
    const plans = [plan('a'), plan('b'), plan('c'), plan('d')];
    expect(rankPlans(viewer, plans, '2026-12-10')).toEqual(rankPlans(viewer, [...plans].reverse(), '2026-12-10'));
  });
  it('la ville d’une zone', () => {
    expect(planCityOfZone({ city: 'Paris' })).toBe('paris');
    expect(planCityOfZone({ city: 'Grenoble' })).toBeNull();
    expect(planCityOfZone(null)).toBeNull();
  });
});
