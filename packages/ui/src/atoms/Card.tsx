import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { InkProvider } from '../lib/ink';
import { InsetRadius } from '../lib/inset';
import { color, density, inner, radius, shadow, size, space, theme, veil, themed } from '../theme';
import { Pressable } from './Pressable';

export interface CardProps {
  children?: ReactNode;
  /** `panel` : carte blanche à ombre douce (défaut, §9.13) ; `raised` : surface secondaire ; `outline` : transparente bordée. */
  tone?: 'panel' | 'raised' | 'outline';
  /** Bordure d'accent (élément sélectionné ou mis en avant). */
  highlight?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Carte (rayon 22, un seul niveau de surface au-dessus du fond). Devient touchable si `onPress` est fourni. */
export function Card({ children, tone = 'panel', highlight, padding = 'md', onPress, accessibilityLabel, style }: CardProps) {
  const s = [
    styles.base,
    tone === 'panel' && styles.panel,
    tone === 'raised' && styles.raised,
    tone === 'outline' && styles.outline,
    // Sans `padding: 0` pour `none` : sur le web, le raccourci écraserait les `paddingHorizontal`… passés en style.
    padding === 'none' ? null : { padding: padding === 'md' ? density.cardPad : space[padding] },
    highlight ? { borderColor: highlight } : null,
    style,
  ];
  const pad = padding === 'none' ? null : padding === 'md' ? density.cardPad : space[padding];
  const body = (
    <InsetRadius.Provider value={pad === null ? null : inner(radius.card, pad)}>
      <InkProvider value={color.white} mute={color.mute}>
        {children}
      </InkProvider>
    </InsetRadius.Provider>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel} scaleTo={0.98} style={s}>
        {body}
      </Pressable>
    );
  }
  return <View style={s}>{body}</View>;
}

const styles = themed(() => ({
  // Bordure fine seulement en sombre (où l'ombre ne se voit pas) ; en clair, l'ombre douce détache la carte.
  base: { borderRadius: radius.card, borderWidth: theme.scheme === 'dark' ? size.border : 0, borderColor: veil.line },
  panel: { backgroundColor: color.panel, ...shadow.card },
  raised: { backgroundColor: color.card, borderWidth: 0 },
  outline: { borderWidth: size.border },
}));
