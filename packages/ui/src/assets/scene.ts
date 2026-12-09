/**
 * Scène V7 du minimoa (accueil) : où se pose la bulle et à quelle taille est le minimoa. Pur (sans React Native),
 * testé dans `scene.test.ts`.
 */
import type { Outfit, Species } from '@blowy/domain';

import { fitAnchor, hasOutfit, headwearSpan } from './fit';
import { bodyPoseFor, RENDER_RATIO } from './pets';

/** Bulle de la scène V7 : son haut, sa marge droite, sa taille de texte, ses lignes (2, ou 3 décalée), sa queue. */
export const SCENE_SPEECH = { top: 66, right: 14, padV: 8, size: 15, lines: 2, linesShifted: 3, tail: 7, maxWidth: 220, minWidth: 104 } as const;
/** Le minimoa de la scène est posé à 10,5 % du bas : le bas de sa toile est à 89,5 % de la hauteur. */
export const SCENE_GROUND = 0.895;
/** La tête, en fractions de la toile : demi-largeur et profondeur sous `headTop` jusqu'à sa partie la plus large. */
const HEAD = { half: 0.3, depth: 0.16 } as const;
/** Air entre la bulle (queue comprise) et le couvre-chef. */
export const SCENE_AIR = 8;
/** Plancher de la réduction du minimoa, en dernier recours (168/105 pour 198/124). */
export const SCENE_MIN_SCALE = 0.85;

/** Où se pose la bulle et à quelle taille est le minimoa (scène V7). */
export interface SceneLayout {
  petSize: number;
  /** null : bulle à sa place (en haut à droite) ; sinon, bord gauche de la bulle, à droite du couvre-chef. */
  bubbleLeft: number | null;
  lines: number;
  /** Queue retirée quand la bulle ne pointe plus vers la tête. */
  tail: boolean;
}

/**
 * Le minimoa garde sa taille (`max`) : c'est la bulle qui s'adapte au couvre-chef. Seule compte la largeur réelle du
 * couvre-chef dans la tranche que la bulle occupe (`headwearSpan`, + 8 pt d'air) : si elle la croise, la bulle passe à
 * droite du chapeau (bord gauche ≥ bord du chapeau dans la tranche + 8 pt), sur 3 lignes au plus, sans queue si elle ne
 * pointe plus vers la tête. La taille est fixée une fois par tenue d'après la bulle la plus large possible (220 pt,
 * 2 lignes) : d'une phrase à l'autre, et avec ou sans bulle, seule la bulle bouge. Le minimoa ne rapetisse qu'en
 * dernier recours (bulle trop étroite même ainsi), jamais sous 0,85 × max.
 */
export function sceneLayout(i: {
  width: number;
  height: number;
  species: Species;
  outfit: Outfit | null | undefined;
  pose?: string;
  max: number;
  bubble: { width: number; height: number } | null;
}): SceneLayout {
  const full: SceneLayout = { petSize: i.max, bubbleLeft: null, lines: SCENE_SPEECH.lines, tail: true };
  if (i.width <= 0) return full;
  const pose = bodyPoseFor(i.pose ?? 'neutre');
  const hatted = hasOutfit(i.outfit);
  const headTop = fitAnchor(i.species, 'headTop', pose).y;
  const cx = i.width / 2;
  const fits = (size: number, b: { width: number; height: number }): SceneLayout | null => {
    const h = size / RENDER_RATIO;
    const boxTop = i.height * SCENE_GROUND - h;
    const bRight = i.width - SCENE_SPEECH.right;
    const bLeft = bRight - b.width;
    const bBottom = SCENE_SPEECH.top + b.height + SCENE_SPEECH.tail;
    // Le chapeau ne compte que dans la tranche que la bulle occupe (haut de bulle → bas + air) : sa largeur au ras du
    // bord, pas celle de la visière plus bas.
    const band = { top: (SCENE_SPEECH.top - boxTop) / h, bottom: (bBottom + SCENE_AIR - boxTop) / h };
    const span = hatted ? headwearSpan(i.species, i.outfit, band, pose) : null;
    // La tête elle-même (sans chapeau aussi) : une demi-ellipse sous `headTop`, la plus large au plus près de son centre.
    const headHalf = band.bottom > headTop ? HEAD.half * Math.sqrt(Math.max(0, 1 - ((Math.max(band.top, Math.min(band.bottom, headTop + HEAD.depth)) - (headTop + HEAD.depth)) / HEAD.depth) ** 2)) : -1;
    const obstacle = Math.max(span ? span.right - 0.5 : -1, headHalf);
    const hatRight = obstacle < 0 ? -Infinity : cx + obstacle * size;
    if (obstacle < 0 || bLeft >= hatRight + SCENE_AIR) return { petSize: size, bubbleLeft: null, lines: SCENE_SPEECH.lines, tail: true };
    const left = Math.ceil(hatRight + SCENE_AIR);
    if (bRight - left < SCENE_SPEECH.minWidth) return null;
    // La queue (en bas à gauche) pointe encore vers la tête si la bulle commence au-dessus d'elle.
    const headRight = cx + size * 0.3;
    return { petSize: size, bubbleLeft: left, lines: SCENE_SPEECH.linesShifted, tail: left <= headRight };
  };
  // Taille fixée une fois par tenue, avec la bulle la plus large possible (220 pt, 2 lignes) : d'une phrase à l'autre,
  // seule la bulle bouge, jamais le minimoa.
  const widest = { width: SCENE_SPEECH.maxWidth, height: SCENE_SPEECH.padV * 2 + 2 * Math.round(SCENE_SPEECH.size * 1.34) };
  const floor = Math.round(i.max * SCENE_MIN_SCALE);
  let stable = floor;
  for (let size = i.max; size >= floor; size -= 2) {
    if (fits(size, widest)) {
      stable = size;
      break;
    }
  }
  if (!i.bubble) return { ...full, petSize: hatted ? stable : i.max };
  const real = fits(stable, i.bubble);
  if (real) return real;
  return { petSize: stable, bubbleLeft: Math.ceil(cx + (stable / 2) * 0.6 + SCENE_AIR), lines: SCENE_SPEECH.linesShifted, tail: false };
}

