import type { Paywall } from '@blowy/contract';
import { TRIAL_DAYS, TRIAL_REMINDER_DAY } from '@blowy/domain';
import { describe, expect, it } from 'vitest';

import { perkOrder, trialTimeline } from './paywall';

const TRIAL: Paywall['trial'] = { days: TRIAL_DAYS, reminderDay: TRIAL_REMINDER_DAY, timeline: [], eligible: true };
const NOW = new Date('2026-12-13T10:00:00Z');

describe('feuille Minimoa+ (W-B8)', () => {
  it('l’avantage en tête suit le point d’entrée', () => {
    expect(perkOrder('map')[0]).toBe('people_around');
    expect(perkOrder('change_city')[0]).toBe('change_city');
    expect(perkOrder('generic')[0]).toBe('wider_radius');
    expect(perkOrder('far_away')).toEqual(['wider_radius', 'people_around', 'change_city']);
  });

  it('frise : aujourd’hui, le rappel deux jours avant la fin (celui que le serveur envoie), la fin et le prix', () => {
    const steps = trialTimeline(NOW, 7, '59,99 € par an', 'Nino', TRIAL);
    expect(steps.map((s) => s.key)).toEqual(['today', 'remind', 'end']);
    expect(steps[1]).toMatchObject({ when: '18 décembre', what: 'Nino te prévient' });
    expect(steps[2]).toMatchObject({ when: '20 décembre', what: '59,99 € par an' });
  });

  it('pas de ligne « te prévient » sans rappel réel', () => {
    expect(trialTimeline(NOW, 7, '59,99 € par an', 'Nino', undefined).map((s) => s.key)).toEqual(['today', 'end']);
    // Essai d'un jour : le rappel tomberait avant aujourd'hui.
    expect(trialTimeline(NOW, 1, '59,99 € par an', 'Nino', TRIAL).map((s) => s.key)).toEqual(['today', 'end']);
  });
});
