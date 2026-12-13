import { Text as RNText, type StyleProp, StyleSheet, type TextStyle } from 'react-native';

import { useInk, useMute } from '../lib/ink';
import { countRunWords, normalizeRuns, revealTokens } from '../lib/runs';
import { DISPLAY_SCALE, displayLeading, displaySize, displayTracking } from '@blowy/tokens';

import { alpha, opacity, type } from '../theme';
import type { TitleContent, TitleSegment } from '../types';
import { fitLineHeight, scaleCap } from './Text';

export interface TitleProps {
  /** Texte ou segments `[{ text, dim? }]` ; `\n` dans un segment force un retour à la ligne. */
  text: TitleContent;
  variant?: 'hero' | 'h1' | 'h2' | 'h3';
  /** Corps personnalisé (ex. 64 pour « CHATS · 5 ») ; interlignage serré comme les maquettes. */
  size?: number;
  color?: string;
  center?: boolean;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  /**
   * Nombre de mots montrés (titre qui s'écrit mot à mot, voir `useReveal` et `countWords`) ; les suivants gardent
   * leur place en encre transparente (rien ne saute). Défaut : tout.
   */
  reveal?: number;
}

/** Chasse des capitales de Bricolage Grotesque ExtraBold (em, mesurée), pour estimer la largeur d'une ligne de titre sans la rendre. */
const ALLO: Record<string, number> = {
  A: 0.712, B: 0.692, C: 0.685, D: 0.705, E: 0.632, F: 0.601, G: 0.729, H: 0.73, I: 0.303, J: 0.382, K: 0.697, L: 0.509, M: 0.955,
  N: 0.79, O: 0.725, P: 0.654, Q: 0.726, R: 0.688, S: 0.658, T: 0.579, U: 0.733, V: 0.682, W: 1.001, X: 0.719, Y: 0.662, Z: 0.576,
  '.': 0.252, ',': 0.212, '!': 0.303, '?': 0.425, ':': 0.262, '’': 0.219, "'": 0.187, ' ': 0.223, '-': 0.359, '%': 0.992, '+': 0.534,
  '0': 0.67, '1': 0.36, '2': 0.613, '3': 0.611, '4': 0.638, '5': 0.615, '6': 0.662, '7': 0.517, '8': 0.661, '9': 0.658,
};
const glyphEm = (ch: string): number => (ALLO[ch] ?? ALLO[ch.normalize('NFD')[0] ?? ''] ?? 0.7) + displayTracking;

/**
 * Largeur de la ligne la plus longue d'un titre, par point de taille « de maquette » (la taille passée à `Title`) :
 * multiplier par la taille donne des points.
 */
export function titleWidthEm(text: TitleContent): number {
  const raw = typeof text === 'string' ? text : text.map((s) => s.text).join('');
  return Math.max(0, ...raw.toUpperCase().split('\n').map((line) => [...line.trim()].reduce((w, ch) => w + glyphEm(ch), 0))) * DISPLAY_SCALE;
}

/**
 * Corps d'un titre pour que sa ligne la plus longue tienne dans `width` (un mot ne se coupe jamais : « SOCIABLE » ne
 * doit pas passer sous le minimoa). Entre `min` et `max`.
 */
export function fitTitleSize(text: TitleContent, max: number, width: number, min = 34): number {
  const em = titleWidthEm(text);
  if (em <= 0 || width <= 0) return max;
  return Math.max(min, Math.min(max, Math.floor(width / em)));
}

/** Nombre de mots d'un titre (pour `reveal`). */
export function countWords(text: TitleContent): number {
  return countRunWords(typeof text === 'string' ? [{ text }] : text);
}

/** Titre en capitales (Bricolage Grotesque ExtraBold), avec sa partie estompée. `size` est une taille de maquette (`displaySize`). */
export function Title({ text, variant = 'h1', size, color, center, numberOfLines, style, accessibilityLabel, reveal }: TitleProps) {
  const contextInk = useInk();
  const mute = useMute();
  const ink = color ?? contextInk;
  const segments = typeof text === 'string' ? [{ text }] : text;
  // Un seul `Text` parent ; espaces des jointures au début du morceau suivant (voir `lib/runs`).
  const runs = normalizeRuns(segments);
  const fontSize = size === undefined ? type[variant].fontSize : displaySize(size);
  const metrics = { fontSize, lineHeight: Math.round(fontSize * displayLeading), letterSpacing: fontSize * displayTracking };
  // Segments estompés : la couleur secondaire du contexte (texte2 sur le fond, encre des scènes sur une scène),
  // jamais une encre transparente (2:1 sur le corail).
  const dimColor = color && color !== contextInk ? alpha(color, opacity.mute) : mute;
  const composed = [type[variant], styles.base, { color: ink }, metrics, center && styles.center, style];
  return (
    <RNText
      maxFontSizeMultiplier={Math.min(1.5, scaleCap(fontSize) ?? 1.5)}
      accessibilityRole="header"
      accessibilityLabel={accessibilityLabel ?? segments.map((s) => s.text).join('')}
      numberOfLines={numberOfLines}
      // Un titre ne se touche pas : `fitLineHeight` agrandit son cadre vers le haut (iOS, web) et il couvrirait
      // les boutons juste au-dessus (la croix de Minimoa+).
      pointerEvents="none"
      style={[composed, fitLineHeight(composed, { lines: numberOfLines })]}
    >
      {reveal === undefined
        ? runs.map((s, i) => {
            const tint = runTint(s, dimColor);
            return tint ? (
              <RNText key={i} style={{ color: tint }}>
                {s.text}
              </RNText>
            ) : (
              s.text
            );
          })
        : revealSegments(runs, reveal, dimColor)}
    </RNText>
  );
}

const runTint = (s: TitleSegment, dimColor: string): string | undefined => s.color ?? (s.dim ? dimColor : undefined);

/**
 * Mots un à un ; au-delà de `count`, encre transparente (la mise en page ne bouge pas). Chaque mot porte l'espace qui
 * le précède : aucun morceau ne finit par une espace, aucun n'est fait que d'espaces.
 */
function revealSegments(runs: readonly TitleSegment[], count: number, dimColor: string) {
  return revealTokens(runs).map((t, i) => {
    const hidden = t.word >= count;
    const tint = hidden ? 'transparent' : runTint(t.run, dimColor);
    return tint ? (
      <RNText key={i} style={{ color: tint }}>
        {t.text}
      </RNText>
    ) : (
      t.text
    );
  });
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
  center: { textAlign: 'center' },
});
