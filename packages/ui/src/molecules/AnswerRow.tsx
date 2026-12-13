import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, extra, radius, shadow, size, themed, veil } from '../theme';

export interface AnswerRowProps {
  label: string;
  /** Picto au trait (28 pt) ou emoji, à gauche. */
  icon?: ReactNode;
  selected?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}

/**
 * Une réponse de la séance (V7-Seance `.option`) : carte blanche de 64 pt au moins (rayon 12), picto, libellé 16 pt
 * sur deux lignes, rond à droite ; choisie, la surface, un contour d'accent et une coche à l'encre.
 */
export function AnswerRow({ label, icon, selected = false, onPress, accessibilityLabel }: AnswerRowProps) {
  return (
    <Pressable
      onPress={onPress}
      haptic="selection"
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      scaleTo={0.98}
      style={[styles.row, selected ? styles.on : null]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text variant="bodyBold" size={16} style={styles.label}>
        {label}
      </Text>
      {selected ? (
        <View style={styles.check}>
          <Glyph name="check" size={13} color={color.dark} />
        </View>
      ) : (
        <View style={styles.ring} />
      )}
    </Pressable>
  );
}

const styles = themed(() => ({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    // Rayon de tuile, pas une pilule : une réponse peut tenir sur deux ou trois lignes.
    borderRadius: radius.tile,
    backgroundColor: color.panel,
    borderWidth: 2,
    borderColor: veil.line,
    ...shadow.card,
  },
  on: { backgroundColor: color.card, borderColor: color.link },
  icon: { width: 28, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, minWidth: 0, lineHeight: 20 },
  ring: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: extra.trait },
  check: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent },
  touch: { minHeight: size.touch },
}));
