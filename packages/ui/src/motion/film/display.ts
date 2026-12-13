import { displayTracking, font } from '@blowy/tokens';
import type { TextStyle } from 'react-native';

/** Titre du film : Bricolage Grotesque 800 en capitales, interlignage serré, approche des titres. */
export function displayType(size: number, color: string): TextStyle {
  return {
    fontFamily: font.display,
    fontSize: size,
    lineHeight: Math.round(size * 1.02),
    letterSpacing: size * displayTracking,
    textAlign: 'center',
    color,
    includeFontPadding: false,
  };
}
