/**
 * Taille d'un titre qui remplit la largeur : calculée avant le rendu, à partir de la chasse des capitales de la police
 * des titres (`displayMetrics.ts`). Un mot plus long (néerlandais, portugais) prend simplement un corps plus petit.
 */
import { displayTracking } from '@blowy/tokens';

import { FACE_METRICS } from './displayMetrics';

/** Caractère du film mesuré : titres de la marque, version étroite, phrases douces (Open Runde). */
export type FaceName = keyof typeof FACE_METRICS;

/** Largeur d'une ligne en cadratins (approche des titres comprise), à corps 1. */
export function displayEm(text: string, face: FaceName = 'display'): number {
  const m = FACE_METRICS[face];
  let w = 0;
  const chars = [...text];
  for (const ch of chars) w += (m.advance[ch] ?? m.advance[ch.toUpperCase()] ?? m.widest) / 1000;
  return w + (face === 'soft' ? -0.01 : displayTracking) * Math.max(0, chars.length - 1);
}

/** Hauteur des capitales d'un caractère, en cadratins. */
export const capEm = (face: FaceName): number => FACE_METRICS[face].capHeight / 1000;

export interface FitOptions {
  /** Largeur à remplir (pt). */
  width: number;
  /** Corps maximal : un mot court ne devient pas gigantesque. */
  max?: number;
  /** Corps minimal (pt). */
  min?: number;
  /** Caractère (défaut : titres de la marque). */
  face?: FaceName;
}

/** Le corps qui fait tenir la plus longue des lignes dans `width` (toutes les lignes au même corps). */
export function fitDisplaySize(lines: readonly string[], { width, max = 400, min = 12, face = 'display' }: FitOptions): number {
  const widest = Math.max(0.01, ...lines.map((l) => displayEm(l, face)));
  // Petite marge : le rendu des glyphes (débords, crénage) n'est jamais exactement la somme des chasses.
  const size = (width * 0.97) / widest;
  return Math.floor(Math.max(min, Math.min(max, size)));
}

/**
 * Lignes équilibrées : une phrase trop longue pour une ligne est coupée en lignes de longueurs voisines, jamais un
 * mot seul sur la dernière (« pour / toi ? »).
 */
export function balanceLines(words: readonly string[], maxChars: number): string[][] {
  const total = words.join(' ').length;
  const count = Math.max(1, Math.ceil(total / Math.max(1, maxChars)));
  if (count === 1) return [[...words]];
  const target = total / count;
  const lines: string[][] = [[]];
  let length = 0;
  for (const word of words) {
    const line = lines[lines.length - 1]!;
    if (line.length > 0 && lines.length < count && length + word.length / 2 > target) {
      lines.push([word]);
      length = word.length;
    } else {
      line.push(word);
      length += (line.length > 1 ? 1 : 0) + word.length;
    }
  }
  return lines;
}
