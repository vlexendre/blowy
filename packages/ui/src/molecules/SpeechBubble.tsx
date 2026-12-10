import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Text } from '../atoms/Text';
import { InkProvider } from '../lib/ink';
import { highlightRuns, normalizeRuns, revealTokens } from '../lib/runs';
import { useReveal } from '../motion/reveal';
import { TypingDots } from '../motion/TypingDots';
import { color, radius, shadow, space, veil, themed } from '../theme';

export interface SpeechBubbleProps {
  text: string;
  /** Mot mis en couleur dans la phrase (« salut, moi c'est **nino** »). */
  highlight?: string;
  highlightColor?: string;
  /** `dark` : bulle nuit ; `light` : bulle blanche. */
  tone?: 'dark' | 'light';
  /** Coin pointu : côté de la queue. */
  tail?: 'left' | 'right' | 'none';
  rotate?: number;
  /** Petite bulle à plat (13 pt, sans ombre ni bordure), comme sur le panneau de Mon pet. */
  compact?: boolean;
  /** Bulle de chat à plat (`.bub` : 15 pt normal, mot en couleur gras, sans ombre ni bordure), comme V6-Craft. */
  chat?: boolean;
  /**
   * La bulle « écrit » sa phrase : trois points, puis les mots un à un (rejoué quand `text` change).
   * Les mots pas encore écrits gardent leur place (encre transparente) : la bulle ne change pas de taille.
   */
  typing?: boolean;
  /** `lg` : grande bulle de l'hôte de l'inscription (19 pt très gras, toute la largeur disponible). */
  size?: 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}

/** Bulle de parole posée sur un panneau (le pet parle). */
export function SpeechBubble({ text, highlight, highlightColor = color.accent, tone = 'dark', tail = 'left', rotate = 0, compact, chat, typing = false, size = 'md', style }: SpeechBubbleProps) {
  const lg = size === 'lg';
  const dark = tone === 'dark';
  const flat = compact || chat;
  const variant = lg ? 'bodyHeavy' : flat ? 'body' : 'bodyBold';
  const fontSize = lg ? 19 : compact ? 13 : 15;
  // Un seul `Text` parent, le mot en couleur imbriqué ; espaces des jointures gérées par `lib/runs` (« enchanté, Tom ! »).
  const runs = normalizeRuns(highlightRuns(text, highlight));
  const tokens = typing ? revealTokens(runs) : [];
  const words = tokens.filter((t) => t.word >= 0).length;
  const shown = useReveal(words, { enabled: typing, step: lg ? 60 : 55, delay: lg ? 360 : 300, key: text });
  // `dark` (V6 : bulle de nuit) : carte du mode, encre du mode ; claire : blanche à l'encre des scènes, dans les deux modes.
  const ink = dark ? color.white : color.scene;
  return (
    <View
      style={[
        styles.base,
        compact ? styles.compact : chat ? styles.chat : shadow.soft,
        { backgroundColor: dark ? color.panel : color.pure, transform: rotate ? [{ rotate: `${rotate}deg` }] : undefined },
        tail === 'left' && (flat ? styles.compactTailLeft : styles.tailLeft),
        tail === 'right' && (flat ? styles.compactTailRight : styles.tailRight),
        dark && !flat && styles.border,
        lg && styles.lg,
        style,
      ]}
    >
      <InkProvider value={ink}>
        <Text variant={variant} size={fontSize} style={lg ? styles.lgText : undefined} accessibilityLabel={typing ? text : undefined}>
          {typing
            ? tokens.map((t, i) => {
                const visible = t.word < shown;
                if (visible && !t.run.hot) return t.text;
                return (
                  <Text key={i} variant={t.run.hot && chat ? 'bodyBold' : variant} size={fontSize} color={visible ? highlightColor : 'transparent'}>
                    {t.text}
                  </Text>
                );
              })
            : runs.map((r, i) =>
                r.hot ? (
                  <Text key={i} variant={chat ? 'bodyBold' : variant} size={fontSize} color={highlightColor}>
                    {r.text}
                  </Text>
                ) : (
                  r.text
                ),
              )}
        </Text>
        {typing && shown === 0 && words > 0 ? <TypingDots color={ink} size={6} style={styles.dots} /> : null}
      </InkProvider>
    </View>
  );
}

const styles = themed(() => ({
  dots: { position: 'absolute', left: space.md + 2, top: 0, bottom: 0 },
  base: { alignSelf: 'flex-start', maxWidth: 260, paddingHorizontal: space.md + 2, paddingVertical: space.sm + 2, borderRadius: radius.md + 2 },
  tailLeft: { borderBottomLeftRadius: space.xs },
  tailRight: { borderBottomRightRadius: space.xs },
  border: { borderWidth: 1, borderColor: veil.glass },
  compact: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 18 },
  chat: { maxWidth: 300, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20 },
  compactTailLeft: { borderBottomLeftRadius: 6 },
  compactTailRight: { borderBottomRightRadius: 6 },
  lg: { maxWidth: '100%', paddingHorizontal: space.lg, paddingVertical: space.md, borderRadius: radius.lg - 6 },
  lgText: { lineHeight: 24 },
}));
