import { describe, expect, it } from 'vitest';

import { speciesGradient } from '@blowy/tokens';

import { HELLO_AFTER_MS, WELCOME_AFTER_MS, homeEntrance, homePanelGradient, homeState } from './logic';


describe('homeState : la séance du jour vue de l’accueil (V7)', () => {
  it('à faire : « J’ai 5 questions pour toi. », humeur tranquille (ou en pleine forme)', () => {
    expect(homeState({ today: 'todo', asleep: false, shape: 'normal' })).toEqual({ seance: 'todo', bubble: 'questions', mood: 'calm' });
    expect(homeState({ today: 'todo', asleep: false, shape: 'en_forme' }).mood).toBe('great');
  });
  it('faite (bonus et révision compris) : « Séance faite », bulle de fin, content', () => {
    for (const today of ['done', 'bonus', 'all_done'] as const) expect(homeState({ today, asleep: false, shape: 'normal' })).toEqual({ seance: 'done', bubble: 'done', mood: 'content' });
  });
  it('sieste : « Zzz… », la séance reste à sa place', () => {
    expect(homeState({ today: 'todo', asleep: true, shape: 'normal' })).toEqual({ seance: 'todo', bubble: 'sleep', mood: 'asleep' });
  });
  it('pas encore lue : aucun bloc inventé, aucune bulle', () => {
    expect(homeState({ today: null, asleep: false, shape: 'normal' })).toEqual({ seance: null, bubble: null, mood: 'content' });
  });
  it('jamais de bouderie : une forme « boude » donne une humeur tranquille', () => {
    expect(homeState({ today: 'todo', asleep: false, shape: 'boude' }).mood).toBe('calm');
  });
});

describe('homePanelGradient : la scène à la couleur du minimoa', () => {
  it('aucune des 4 espèces n’a un panneau de carte ou de fond', () => {
    for (const species of Object.keys(speciesGradient) as (keyof typeof speciesGradient)[]) expect(['accent', 'night']).not.toContain(homePanelGradient(species));
    expect(Object.keys(speciesGradient)).toHaveLength(4);
    expect(homePanelGradient('pia')).toBe('lavande');
    expect(homePanelGradient('nino')).toBe(speciesGradient.nino);
  });
});

describe('homeEntrance : un moment par ouverture, jamais de reproche', () => {
  const now = 1_000_000_000_000;
  it('première ouverture : il arrive en marchant', () => {
    expect(homeEntrance({ last: null, now, night: false })).toBe('arrive');
  });
  it('après 12 h : coucou ; la nuit : il bâille ; après 3 jours : bras ouverts', () => {
    expect(homeEntrance({ last: now - HELLO_AFTER_MS - 1, now, night: false })).toBe('wave');
    expect(homeEntrance({ last: now - HELLO_AFTER_MS - 1, now, night: true })).toBe('yawn');
    expect(homeEntrance({ last: now - WELCOME_AFTER_MS - 1, now, night: true })).toBe('welcome');
  });
});
