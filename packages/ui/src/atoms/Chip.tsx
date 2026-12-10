import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { InkProvider } from '../lib/ink';
import { hitSlopFor, layout } from '../lib/styles';
import { alpha, color, gradient, radius, space, live } from '../theme';
import { Pressable } from './Pressable';
import { Text } from './Text';

export type ChipTone = 'glass' | 'accent' | 'dark' | 'light' | 'coral' | 'rose' | 'orange' | 'violet' | 'sky';

export interface ChipProps {
  label: string;
  /** Rend la puce sélectionnable (rôle `button`, état `selected`). */
  onPress?: () => void;
  selected?: boolean;
  tone?: ChipTone;
  /** Élément à gauche (point, mini avatar, icône). */
  left?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Encre du libellé ; défaut celle du ton (ex. jaune sur une puce sombre). */
  ink?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const TONES: Record<ChipTone, { bg: string; ink: string }> = live(() => ({
  glass: { bg: color.card, ink: color.white },
  accent: { bg: color.accent, ink: color.dark },
  dark: { bg: color.scene, ink: color.pure },
  light: { bg: color.panel, ink: color.white },
  coral: { bg: color.coral, ink: color.scene },
  rose: { bg: color.rose, ink: color.scene },
  orange: { bg: color.orange, ink: color.scene },
  violet: { bg: gradient.lavande[0], ink: color.scene },
  // Gel de série (V6-GSerie) : bleu glacier, encre du mode.
  sky: { bg: alpha(color.sky, 0.22), ink: color.white },
}));

const HEIGHT = { sm: 24, md: 30, lg: 44 } as const;

/** Puce pilule (`.chip`) : étiquette, filtre ou mot à choisir. */
export function Chip({
  label,
  onPress,
  selected,
  tone = 'glass',
  left,
  size = 'md',
  ink,
  accessibilityLabel,
  style,
}: ChipProps) {
  const t = TONES[selected ? 'accent' : tone];
  const h = HEIGHT[size];
  const content = (
    <InkProvider value={(!selected && ink) || t.ink}>
      {left}
      <Text
        variant="bodyHeavy"
        size={size === 'sm' ? 11 : size === 'lg' ? 15 : 12}
        numberOfLines={1}
        style={styles.label}
      >
        {label}
      </Text>
    </InkProvider>
  );
  const s = [
    styles.base,
    layout.row,
    { height: h, backgroundColor: t.bg, paddingHorizontal: size === 'sm' ? space.sm + 1 : space.md },
    style,
  ];
  if (!onPress) return <View style={s}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      haptic="selection"
      bounceKey={!!selected}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected }}
      hitSlop={hitSlopFor(h)}
      style={s}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.chip, gap: space.xs + 2, alignSelf: 'flex-start' },
  // Dans une puce bornée en largeur (`maxWidth`), le libellé se raccourcit au lieu de déborder.
  label: { flexShrink: 1 },
});
