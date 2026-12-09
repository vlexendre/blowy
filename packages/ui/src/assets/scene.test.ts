import { ITEMS, type Species } from '@blowy/domain';
import { describe, expect, it, vi } from 'vitest';

// Les images des poses (require d'un .webp) ne se chargent pas hors de Metro : seul le nom de la pose sert ici.
vi.mock('./pets', () => ({ bodyPoseFor: (p: string) => p, RENDER_RATIO: 0.9 }));

import { SCENE_SPEECH, sceneLayout } from './scene';

const SPECIES: Species[] = ['nino', 'suzie', 'gaston', 'pia'];
const HATS = ITEMS.filter((i) => i.slot === 'head').map((i) => i.id);
/** Scène de l'accueil : 390 → 358 × 360, max 198 ; 375 (petit écran) → 343 × 276, max 150. */
const SCREENS = [
  { name: '390', width: 358, height: 360, max: 198 },
  { name: '375', width: 343, height: 276, max: 150 },
] as const;
const PHRASES = [
  { width: 90, height: 36 },
  { width: 180, height: 36 },
  { width: 220, height: 56 },
];

describe('sceneLayout : le minimoa garde sa taille, la bulle s’adapte', () => {
  it('sans couvre-chef : toujours la taille pleine', () => {
    for (const s of SCREENS) for (const sp of SPECIES) for (const b of [null, ...PHRASES]) expect(sceneLayout({ ...s, species: sp, outfit: null, bubble: b }).petSize).toBe(s.max);
  });

  it('avec couvre-chef : même taille d’une phrase à l’autre, avec ou sans bulle (fixée par tenue)', () => {
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of HATS) {
          const sizes = new Set([null, ...PHRASES].map((b) => sceneLayout({ ...s, species: sp, outfit: { head: hat }, bubble: b }).petSize));
          expect(sizes.size, `${s.name} ${sp} ${hat}`).toBe(1);
        }
  });

  it('avec couvre-chef : jamais sous 0,85, bulle décalée jamais trop étroite ; la taille pleine pour une bonne part des chapeaux', () => {
    const shrunk: string[] = [];
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of HATS) {
          const l = sceneLayout({ ...s, species: sp, outfit: { head: hat }, bubble: { width: SCENE_SPEECH.maxWidth, height: 56 } });
          expect(l.petSize).toBeGreaterThanOrEqual(Math.round(s.max * 0.85));
          if (l.petSize < s.max) shrunk.push(`${s.name} ${sp} ${hat} ${l.petSize}`);
          if (l.bubbleLeft !== null) expect(s.width - SCENE_SPEECH.right - l.bubbleLeft).toBeGreaterThanOrEqual(SCENE_SPEECH.minWidth);
        }
    // Mesure du 9/12 : 29 tenues gardent 198 pt en 390 (bulle de 220 pt sur 2 lignes) ; ne doit pas reculer.
    const full390 = SPECIES.length * HATS.length - shrunk.filter((x) => x.startsWith('390')).length;
    expect(full390).toBeGreaterThanOrEqual(29);
  });
});
