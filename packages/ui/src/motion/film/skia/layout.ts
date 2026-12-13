import { Skia, type SkFont, type SkTypeface } from '@shopify/react-native-skia';

import { FACE_METRICS } from '../displayMetrics';
import type { FilmFace } from './stage';

/** Un signe posé : identifiant de glyphe, abscisse dans la ligne, largeur. */
export interface PlacedGlyph {
  id: number;
  x: number;
  w: number;
  char: string;
}

export interface LineLayout {
  font: SkFont;
  size: number;
  glyphs: PlacedGlyph[];
  width: number;
  /** Hauteur des capitales (pt). */
  cap: number;
}

/** Approche des mots du film (fraction du corps) : serré pour les capitales géantes. */
const TRACKING: Record<string, number> = { condensed: -0.01, display: -0.02, soft: -0.01 };

/** Ligne mesurée au vrai (Skia) : chaque signe à sa place, approche comprise. */
export function layoutLine(face: SkTypeface, faceName: FilmFace, text: string, size: number, tracking = TRACKING[faceName] ?? 0): LineLayout {
  const font = Skia.Font(face, size);
  const chars = [...text];
  const ids = font.getGlyphIDs(text);
  const widths = font.getGlyphWidths(ids);
  const glyphs: PlacedGlyph[] = [];
  let x = 0;
  ids.forEach((id, i) => {
    const w = widths[i] ?? 0;
    glyphs.push({ id, x, w, char: chars[i] ?? '' });
    x += w + (i < ids.length - 1 ? tracking * size : 0);
  });
  const cap = (FACE_METRICS[faceName].capHeight / 1000) * size;
  return { font, size, glyphs, width: x, cap };
}

/** Corps qui fait tenir `text` dans `width` (et pas plus grand que `max`). */
export function fitLine(face: SkTypeface, faceName: FilmFace, text: string, width: number, max: number): LineLayout {
  const probe = layoutLine(face, faceName, text, 100);
  const size = Math.max(10, Math.min(max, Math.floor((width / Math.max(1, probe.width)) * 100 * 0.98)));
  return layoutLine(face, faceName, text, size);
}

/** Lignes équilibrées d'une phrase au vrai (Skia) : jamais un mot seul en dernière ligne. */
export function wrapBalanced(face: SkTypeface, faceName: FilmFace, text: string, size: number, width: number): LineLayout[] {
  const words = text.split(' ');
  const space = layoutLine(face, faceName, ' ', size).width;
  const total = layoutLine(face, faceName, text, size).width;
  const count = Math.max(1, Math.ceil(total / width));
  const target = total / count;
  const lines: string[][] = [[]];
  let acc = 0;
  for (const word of words) {
    const w = layoutLine(face, faceName, word, size).width;
    const line = lines[lines.length - 1]!;
    if (line.length > 0 && lines.length < count && acc + w / 2 > target) {
      lines.push([word]);
      acc = w;
    } else {
      line.push(word);
      acc += (line.length > 1 ? space : 0) + w;
    }
  }
  return lines.map((l) => layoutLine(face, faceName, l.join(' '), size));
}
