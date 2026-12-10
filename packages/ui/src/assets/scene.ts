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
/** Air entre la pointe de la queue de la bulle et l'obstacle. */
export const SCENE_TAIL_AIR = 4;
/** Marge ajoutée à la hauteur des phrases mesurées pour fixer la taille. */
export const SCENE_SAMPLE_MARGIN = 3;
/** Réduction permise avant de déplacer la bulle (8 % : 198 → 182, 126 → 116). */
export const SCENE_NUDGE = 0.08;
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
 * Où se pose la bulle et à quelle taille est le minimoa. Obstacles réels dans la tranche que la bulle occupe : le dessin
 * de la pose (houppette, oreilles : `silhouette.json`) et le couvre-chef (`headwearSpan`), avec 8 pt d'air sous le corps
 * de la bulle et au moins 4 pt sous la pointe de sa queue.
 * Priorité : (a) la bulle à sa place, avec sa queue, quitte à réduire le minimoa d'au plus 8 % ; (b) la bulle déplacée à
 * droite de l'obstacle, sur 3 lignes ; (c) seulement si même déplacée elle ne tient pas, réduire jusqu'à 0,85.
 * La taille est fixée une fois par tenue (`stable`), d'après les phrases qui restent affichées dans la scène
 * (`stableSamples`, chacune mesurée entière ; la plus contraignante) : avec ou sans bulle, elle ne bouge plus. Une bulle réelle plus longue ne fait
 * jamais descendre sous `stable` : elle se déplace, ou se tronque à 3 lignes.
 */
export function sceneLayout(i: {
  width: number;
  height: number;
  species: Species;
  outfit: Outfit | null | undefined;
  pose?: string;
  max: number;
  bubble: { width: number; height: number } | null;
  /**
   * Les phrases qui restent affichées dans la scène (questions, repos, sieste, coucou), chacune mesurée entière (largeur
   * et hauteur ensemble). La plus contraignante fixe la taille ; null ou vide : `SCENE_WIDEST`. Les réactions passagères
   * (soins, refus, erreurs) n'y entrent pas : elles se déplacent ou se tronquent.
   */
  stableSamples?: readonly { width: number; height: number }[] | null;
}): SceneLayout {
  if (i.width <= 0) return { petSize: i.max, bubbleLeft: null, lines: SCENE_SPEECH.lines, tail: true };
  const bodyPose = bodyPoseFor(i.pose ?? 'neutre');
  const hatted = hasOutfit(i.outfit);
  const cx = i.width / 2;
  /** Bord droit de l'obstacle (dessin + couvre-chef) dans la tranche de la bulle, en points ; -Infinity si rien. */
  const obstacle = (size: number, b: { width: number; height: number }): number => {
    const h = size / RENDER_RATIO;
    const boxTop = i.height * SCENE_GROUND - h;
    const body = SCENE_SPEECH.top + b.height;
    // 8 pt d'air sous le corps de la bulle, au moins 4 pt sous la pointe de sa queue.
    const bottom = Math.max(body + SCENE_AIR, body + SCENE_SPEECH.tail + SCENE_TAIL_AIR);
    const band = { top: (SCENE_SPEECH.top - boxTop) / h, bottom: (bottom - boxTop) / h };
    const span = hatted ? headwearSpan(i.species, i.outfit, band, bodyPose) : null;
    const right = Math.max(span ? span.right : -1, bodyRightIn(i.species, bodyPose, band));
    return right < 0 ? -Infinity : cx - size / 2 + right * size;
  };
  const bRight = i.width - SCENE_SPEECH.right;
  /** La bulle à sa place (en haut à droite, sa queue vers la tête) tient-elle ? */
  const inPlace = (size: number, b: { width: number; height: number }) => bRight - b.width >= obstacle(size, b) + SCENE_AIR;
  /** La bulle déplacée à droite de l'obstacle (3 lignes), ou null si elle serait trop étroite. */
  const shifted = (size: number, b: { width: number; height: number }): SceneLayout | null => {
    const left = Math.ceil(obstacle(size, b) + SCENE_AIR);
    if (bRight - left < SCENE_SPEECH.minWidth) return null;
    return { petSize: size, bubbleLeft: left, lines: SCENE_SPEECH.linesShifted, tail: left <= cx + size * 0.3 };
  };
  const placed = (size: number): SceneLayout => ({ petSize: size, bubbleLeft: null, lines: SCENE_SPEECH.lines, tail: true });
  const floor = Math.round(i.max * SCENE_MIN_SCALE);
  const nudge = Math.round(i.max * (1 - SCENE_NUDGE));
  /** Priorité : (a) réduire d'au plus 4 % en gardant la bulle à sa place, (b) la déplacer, (c) réduire jusqu'au plancher. */
  const choose = (b: { width: number; height: number }): SceneLayout => {
    for (let size = i.max; size >= nudge; size -= 2) if (inPlace(size, b)) return placed(size);
    const moved = shifted(i.max, b);
    if (moved) return moved;
    for (let size = i.max - 2; size >= floor; size -= 2) {
      if (inPlace(size, b)) return placed(size);
      const m = shifted(size, b);
      if (m) return m;
    }
    return { petSize: floor, bubbleLeft: Math.max(0, bRight - SCENE_SPEECH.minWidth), lines: SCENE_SPEECH.linesShifted, tail: false };
  };
  // Taille fixée une fois par tenue, d'après la plus longue phrase possible : elle ne bouge plus ensuite.
  const samples = i.stableSamples && i.stableSamples.length > 0 ? i.stableSamples : [SCENE_WIDEST];
  // Marge de 3 pt sur la hauteur mesurée (police, Dynamic Type légère) : la bulle réelle tient toujours à sa place.
  const stable = Math.min(...samples.map((b) => choose({ width: b.width, height: b.height + SCENE_SAMPLE_MARGIN }).petSize));
  if (!i.bubble) return placed(stable);
  // Une bulle réelle ne fait jamais descendre sous `stable` : elle se déplace, ou se tronque à 3 lignes.
  if (inPlace(stable, i.bubble)) return placed(stable);
  return shifted(stable, i.bubble) ?? { petSize: stable, bubbleLeft: Math.max(0, bRight - SCENE_SPEECH.minWidth), lines: SCENE_SPEECH.linesShifted, tail: false };
}
