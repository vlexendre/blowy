import { describe, expect, it } from 'vitest';

import { decideIntro, type IntroInputs, shouldRemember } from './logic';

const first: IntroInputs = { seen: false, session: 'none', draftReady: true, startsAtWelcome: true, reducedMotion: false, path: '/' };

describe('film d’ouverture : une seule fois, jamais pour une personne connectée', () => {
  it('premier lancement, pas connecté, vers la bienvenue : il joue', () => {
    expect(decideIntro(first)).toBe('play');
    expect(decideIntro({ ...first, path: '/welcome' })).toBe('play');
  });
  it('déjà vu : jamais deux fois', () => {
    expect(decideIntro({ ...first, seen: true })).toBe('skip');
  });
  it('connecté (même jamais vu, par exemple après une mise à jour) : pas de film, et c’est retenu', () => {
    expect(decideIntro({ ...first, session: 'signedIn' })).toBe('skip');
    expect(shouldRemember('skip', 'signedIn')).toBe(true);
  });
  it('« Réduire les animations » : droit à la bienvenue', () => {
    expect(decideIntro({ ...first, reducedMotion: true })).toBe('skip');
  });
  it('inscription commencée ou lien ouvert au lancement : pas de film', () => {
    expect(decideIntro({ ...first, startsAtWelcome: false })).toBe('skip');
    expect(decideIntro({ ...first, path: '/i/ABC123' })).toBe('skip');
  });
  it('attend de savoir : film vu, session, brouillon', () => {
    expect(decideIntro({ ...first, seen: null })).toBe('wait');
    expect(decideIntro({ ...first, session: 'unknown' })).toBe('wait');
    expect(decideIntro({ ...first, draftReady: false })).toBe('wait');
  });
  it('retenu dès qu’il commence ; pas retenu quand il est seulement sauté (animations réduites)', () => {
    expect(shouldRemember('play', 'none')).toBe(true);
    expect(shouldRemember('skip', 'none')).toBe(false);
  });
});
