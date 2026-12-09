/**
 * Scène V7 du minimoa (accueil) : où se pose la bulle et à quelle taille est le minimoa. Pur (sans React Native),
 * testé dans `scene.test.ts`.
 */
import type { Outfit, Species } from '@blowy/domain';

import { fitAnchor, hasOutfit, headwearSpan } from './fit';
import { bodyPoseFor, RENDER_RATIO } from './pets';
import silhouette from './silhouette.json';

/** Bulle de la scène V7 : son haut, sa marge droite, sa taille de texte, ses lignes (2, ou 3 décalée), sa queue. */
export const SCENE_SPEECH = { top: 66, right: 14, padV: 8, size: 15, lines: 2, linesShifted: 3, tail: 7, maxWidth: 220, minWidth: 96 } as const;
/** Le minimoa de la scène est posé à 10,5 % du bas : le bas de sa toile est à 89,5 % de la hauteur. */
export const SCENE_GROUND = 0.895;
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

/** Bulle de référence quand les phrases possibles ne sont pas encore mesurées : 220 pt sur 2 lignes. */
export const SCENE_WIDEST = { width: SCENE_SPEECH.maxWidth, height: SCENE_SPEECH.padV * 2 + 2 * Math.round(SCENE_SPEECH.size * 1.34) } as const;

type Rows = readonly (readonly number[] | null)[];
const SILHOUETTE = (silhouette as { step: number; poses: Record<string, Record<string, Rows>> });

/**
 * Bord droit du dessin (vrai haut de l'image : houppette, oreilles, antennes) dans une tranche de la toile, en fraction
 * de la largeur, mesuré dans l'image de la pose (`silhouette.json`) ; -1 si le dessin n'y entre pas.
 */
export function bodyRightIn(species: Species, pose: string, band: { top: number; bottom: number }): number {
  const rows = SILHOUETTE.poses[species]?.[pose] ?? SILHOUETTE.poses[species]?.neutre ?? [];
  let right = -1;
  const from = Math.max(0, Math.floor(band.top / SILHOUETTE.step));
  const to = Math.min(rows.length - 1, Math.ceil(band.bottom / SILHOUETTE.step));
  for (let k = from; k <= to; k++) {
    const r = rows[k];
    if (r) right = Math.max(right, r[1] ?? -1);
  }
  return right;
}

/**
 * Le minimoa garde sa taille (`max`) : c'est la bulle qui s'adapte. Obstacles réels dans la tranche que la bulle occupe
 * (haut de bulle → bas + 8 pt) : le dessin de la pose (houppette, oreilles : `silhouette.json`) et le couvre-chef
 * (`headwearSpan`). S'ils la croisent, la bulle passe à droite de l'obstacle (+ 8 pt), sur 3 lignes au plus, sans queue
 * si elle ne pointe plus vers la tête.
 * La taille est fixée une fois par tenue et par pose (`stable`), d'après la plus longue phrase réellement possible dans
 * la scène (`widest`, mesurée depuis les textes) : elle ne saute jamais, avec ou sans bulle. Une phrase plus longue que
 * prévu se déplace ; le minimoa ne rapetisse (plancher 0,85) que si même la bulle déplacée ne tient pas.
 */
export function sceneLayout(i: {
  width: number;
  height: number;
  species: Species;
  outfit: Outfit | null | undefined;
  pose?: string;
  max: number;
  bubble: { width: number; height: number } | null;
  /** La plus longue phrase possible dans la scène, mesurée ; null : `SCENE_WIDEST`. */
  widest?: { width: number; height: number } | null;
}): SceneLayout {
  const full: SceneLayout = { petSize: i.max, bubbleLeft: null, lines: SCENE_SPEECH.lines, tail: true };
  if (i.width <= 0) return full;
  const bodyPose = bodyPoseFor(i.pose ?? 'neutre');
  const hatted = hasOutfit(i.outfit);
  const cx = i.width / 2;
  const fits = (size: number, b: { width: number; height: number }): SceneLayout | null => {
    const h = size / RENDER_RATIO;
    const boxTop = i.height * SCENE_GROUND - h;
    const bRight = i.width - SCENE_SPEECH.right;
    const bLeft = bRight - b.width;
    const bBottom = SCENE_SPEECH.top + b.height + SCENE_SPEECH.tail;
    const band = { top: (SCENE_SPEECH.top - boxTop) / h, bottom: (bBottom + SCENE_AIR - boxTop) / h };
    const span = hatted ? headwearSpan(i.species, i.outfit, band, bodyPose) : null;
    const body = bodyRightIn(i.species, bodyPose, band);
    const right = Math.max(span ? span.right : -1, body);
    const edge = right < 0 ? -Infinity : cx - size / 2 + right * size;
    if (right < 0 || bLeft >= edge + SCENE_AIR) return { petSize: size, bubbleLeft: null, lines: SCENE_SPEECH.lines, tail: true };
    const left = Math.ceil(edge + SCENE_AIR);
    if (bRight - left < SCENE_SPEECH.minWidth) return null;
    // La queue (en bas à gauche) pointe encore vers la tête si la bulle commence au-dessus d'elle.
    const headRight = cx + size * 0.3;
    return { petSize: size, bubbleLeft: left, lines: SCENE_SPEECH.linesShifted, tail: left <= headRight };
  };
  const floor = Math.round(i.max * SCENE_MIN_SCALE);
  const fitFrom = (start: number, b: { width: number; height: number }): SceneLayout | null => {
    for (let size = start; size >= floor; size -= 2) {
      const ok = fits(size, b);
      if (ok) return ok;
    }
    return null;
  };
  const stable = fitFrom(i.max, i.widest ?? SCENE_WIDEST)?.petSize ?? floor;
  if (!i.bubble) return { ...full, petSize: stable };
  const real = fitFrom(stable, i.bubble);
  if (real) return real;
  return { petSize: floor, bubbleLeft: Math.ceil(cx + (floor / 2) * 0.6 + SCENE_AIR), lines: SCENE_SPEECH.linesShifted, tail: false };
}
