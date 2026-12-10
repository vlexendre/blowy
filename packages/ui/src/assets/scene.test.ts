import { ITEMS, type Species } from '@blowy/domain';
import { describe, expect, it, vi } from 'vitest';

// Les images des poses (require d'un .webp) ne se chargent pas hors de Metro : seul le nom de la pose sert ici.
vi.mock('./pets', () => ({ bodyPoseFor: (p: string) => p, RENDER_RATIO: 0.9 }));

import { fitAnchor, headwearRect } from './fit';
import { bodyRightIn, SCENE_SPEECH, sceneLayout } from './scene';

const SPECIES: Species[] = ['nino', 'suzie', 'gaston', 'pia'];
const HATS = ITEMS.filter((i) => i.slot === 'head').map((i) => i.id);
/** Scène de l'accueil : 390 → 358 × 360, max 198 ; 375 (petit écran) → 343 × 276, max 126. */
const SCREENS = [
  { name: '390', width: 358, height: 360, max: 198 },
  { name: '375', width: 343, height: 276, max: 126 },
] as const;
/** Phrases qui restent affichées, mesurées sur iPhone (une ligne : 37 pt) : questions, repos, sieste, coucou. */
const STABLE = [
  { width: 200, height: 37 },
  { width: 172, height: 37 },
  { width: 62, height: 37 },
  { width: 112, height: 37 },
];
const LINE = { width: 200, height: 37 };

/** De combien le couvre-chef dépasse au-dessus du haut du crâne (`headTop`, fraction de la hauteur de la toile). */
function overhang(sp: Species, hat: string): number {
  const rect = headwearRect(sp, { head: hat }, 'neutre');
  return rect ? Math.max(0, fitAnchor(sp, 'headTop', 'neutre').y - rect.top) : 0;
}

const at = (s: (typeof SCREENS)[number], sp: Species, hat: string | null, bubble: { width: number; height: number } | null = LINE) =>
  sceneLayout({ ...s, species: sp, outfit: hat ? { head: hat } : null, bubble, stableSamples: STABLE });

describe('sceneLayout : la bulle reste à sa place, le minimoa garde sa taille', () => {
  it('la silhouette réelle compte : le haut du dessin (houppette, oreilles) est mesuré pour chaque espèce', () => {
    for (const sp of SPECIES) {
      expect(bodyRightIn(sp, 'neutre', { top: 0, bottom: 0.5 })).toBeGreaterThan(0.6);
      expect(bodyRightIn(sp, 'neutre', { top: 0, bottom: 0.02 })).toBeLessThan(0.75);
    }
  });

  it('taille stable : la même avec ou sans bulle, d’une phrase à l’autre (réactions comprises), chapeau ou non', () => {
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of [null, ...HATS]) {
          const sizes = new Set([null, ...STABLE, { width: 220, height: 58 }, { width: 220, height: 79 }].map((b) => at(s, sp, hat, b).petSize));
          expect(sizes.size, `${s.name} ${sp} ${hat ?? 'sans'}`).toBe(1);
        }
  });

  it('sans chapeau et bob : bulle à sa place, avec sa queue, même avec une bulle de 40 pt (marge), en 390 et 375', () => {
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of [null, 'bob']) {
          // Gaston au bob demande plus de 8 % de réduction pour garder la bulle à sa place : au-delà des 8 %, elle se déplace.
          if (sp === 'gaston' && hat === 'bob') continue;
          const l = at(s, sp, hat, { width: 200, height: 40 });
          expect(l.bubbleLeft, `${s.name} ${sp} ${hat ?? 'sans'}`).toBeNull();
          expect(l.tail).toBe(true);
          expect(l.petSize).toBeGreaterThanOrEqual(Math.round(s.max * 0.92));
        }
  });

  it('tout couvre-chef qui dépasse de 10 % au plus au-dessus de la tête : bulle à sa place', () => {
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of HATS.filter((h) => overhang(sp, h) <= 0.1)) expect(at(s, sp, hat).bubbleLeft, `${s.name} ${sp} ${hat}`).toBeNull();
  });

  it('une bulle réelle plus longue (réaction, erreur) se déplace sans changer la taille', () => {
    const l = at(SCREENS[0], 'nino', 'bob', { width: 220, height: 79 });
    expect(l.petSize).toBe(at(SCREENS[0], 'nino', 'bob', null).petSize);
    expect(l.lines).toBe(SCENE_SPEECH.linesShifted);
  });

  it('jamais sous 0,85 ; bulle décalée jamais plus étroite que le minimum ; décompte par catégorie', () => {
    const tally: Record<string, { tenues: number; enPlace: number; deplacees: number; reduites: number }> = {};
    for (const s of SCREENS)
      for (const sp of SPECIES)
        for (const hat of HATS) {
          const l = at(s, sp, hat);
          expect(l.petSize).toBeGreaterThanOrEqual(Math.round(s.max * 0.85));
          if (l.bubbleLeft !== null) expect(s.width - SCENE_SPEECH.right - l.bubbleLeft).toBeGreaterThanOrEqual(SCENE_SPEECH.minWidth);
          const cat = `${s.name} ${overhang(sp, hat) <= 0.1 ? 'petits' : 'grands'}`;
          const c = (tally[cat] ??= { tenues: 0, enPlace: 0, deplacees: 0, reduites: 0 });
          c.tenues += 1;
          if (l.bubbleLeft === null) c.enPlace += 1;
          else c.deplacees += 1;
          if (l.petSize < s.max) c.reduites += 1;
        }
    console.info('décompte', JSON.stringify(tally));
    for (const k of Object.keys(tally)) if (k.endsWith('petits')) expect(tally[k]?.deplacees, k).toBe(0);
  });
});
