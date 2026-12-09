import { ITEMS, type Species } from '@blowy/domain';
import { describe, expect, it, vi } from 'vitest';

// Les images des poses (require d'un .webp) ne se chargent pas hors de Metro : seul le nom de la pose sert ici.
vi.mock('./pets', () => ({ bodyPoseFor: (p: string) => p, RENDER_RATIO: 0.9 }));

import { bodyRightIn, SCENE_SPEECH, sceneLayout } from './scene';

const SPECIES: Species[] = ['nino', 'suzie', 'gaston', 'pia'];
const HATS = ITEMS.filter((i) => i.slot === 'head').map((i) => i.id);
/** Scène de l'accueil : 390 → 358 × 360, max 198 ; 375 (petit écran) → 343 × 276, max 126 (~111 pt de corps, maquette). */
const SCREENS = [
  { name: '390', width: 358, height: 360, max: 198 },
  { name: '375', width: 343, height: 276, max: 126 },
] as const;
/** La plus longue phrase réelle de l'accueil (« J’ai 5 questions pour toi. », une ligne, mesurée sur le web). */
const WIDEST = { width: 200, height: 36 };
const PHRASES = [{ width: 70, height: 36 }, { width: 150, height: 36 }, WIDEST];

describe('sceneLayout : le minimoa garde sa taille, la bulle s’adapte', () => {
  it('la silhouette réelle compte : le haut du dessin (houppette, oreilles) est mesuré pour chaque espèce', () => {
    for (const sp of SPECIES) {
      expect(bodyRightIn(sp, 'neutre', { top: 0, bottom: 0.5 })).toBeGreaterThan(0.6);
      expect(bodyRightIn(sp, 'neutre', { top: 0, bottom: 0.02 })).toBeLessThan(0.75);
    }
  });

  it('taille stable : la même avec ou sans bulle, d’une phrase à l’autre, chapeau ou non', () => {
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const outfit of [null, ...HATS.map((h) => ({ head: h }))]) {
          const sizes = new Set([null, ...PHRASES].map((b) => sceneLayout({ ...s, species: sp, outfit, bubble: b, widest: WIDEST }).petSize));
          expect(sizes.size, `${s.name} ${sp} ${outfit?.head ?? 'sans'}`).toBe(1);
        }
  });

  it('sans couvre-chef : 198 / 126, bulle à sa place avec sa queue, en 390 et en 375', () => {
    for (const s of SCREENS)
      for (const sp of SPECIES) {
        const l = sceneLayout({ ...s, species: sp, outfit: null, bubble: WIDEST, widest: WIDEST });
        expect(l, `${s.name} ${sp}`).toMatchObject({ petSize: s.max, bubbleLeft: null, tail: true });
      }
  });

  it('bob de la maquette : bulle à sa place avec sa queue, au plus 4 % de réduction (390 et 375)', () => {
    for (const scr of SCREENS)
      for (const sp of ['nino', 'suzie', 'pia'] as const) {
        const l = sceneLayout({ ...scr, species: sp, outfit: { head: 'bob' }, bubble: WIDEST, widest: WIDEST });
        expect(l.bubbleLeft, `${scr.name} ${sp}`).toBeNull();
        expect(l.tail).toBe(true);
        expect(l.petSize).toBeGreaterThanOrEqual(Math.round(scr.max * 0.96));
      }
  });

  it('une bulle réelle plus longue ne fait jamais descendre sous la taille stable', () => {
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of HATS) {
          const stable = sceneLayout({ ...s, species: sp, outfit: { head: hat }, bubble: null, widest: WIDEST }).petSize;
          const long = sceneLayout({ ...s, species: sp, outfit: { head: hat }, bubble: { width: 220, height: 76 }, widest: WIDEST });
          expect(long.petSize).toBe(stable);
        }
  });

  it('une phrase plus longue que prévu se déplace (3 lignes, à droite) sans changer la taille', () => {
    const l = sceneLayout({ ...SCREENS[0], species: 'nino', outfit: { head: 'casquette' }, bubble: { width: 220, height: 56 }, widest: WIDEST });
    expect(l.petSize).toBe(198);
    expect(l.bubbleLeft).not.toBeNull();
    expect(l.lines).toBe(SCENE_SPEECH.linesShifted);
  });

  it('jamais sous 0,85 ; bulle décalée jamais plus étroite que le minimum ; décompte des tenues réduites', () => {
    let reduced = 0;
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of HATS) {
          const l = sceneLayout({ ...s, species: sp, outfit: { head: hat }, bubble: WIDEST, widest: WIDEST });
          expect(l.petSize).toBeGreaterThanOrEqual(Math.round(s.max * 0.85));
          if (l.bubbleLeft !== null) expect(s.width - SCENE_SPEECH.right - l.bubbleLeft).toBeGreaterThanOrEqual(SCENE_SPEECH.minWidth);
          if (l.petSize < s.max) reduced += 1;
        }
    // Mesure du 9/12 (bulle à sa place d'abord, ≤ 4 %) : 31 tenues sur 160 réduites, dont 28 de 4 % au plus (petit écran : 126).
    expect(reduced).toBeLessThanOrEqual(31);
  });
});
