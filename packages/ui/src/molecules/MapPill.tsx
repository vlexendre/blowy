import { type StyleProp, View, type ViewStyle } from 'react-native';

import { Glyph, type GlyphName } from '../atoms/Glyph';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, radius, shadow, size as sizes, themed } from '../theme';

export interface MapPillProps {
  label: string;
  onPress: () => void;
  /** Picto au trait avant le libellé (« Liste »). */
  glyph?: GlyphName;
  /** Chevron après le libellé (choix de la zone). */
  chevron?: boolean;
  /** Pilule choisie : encre pleine (blanc en sombre), libellé inversé. */
  selected?: boolean;
  /** Libellé secondaire (« Ce week-end » quand on regarde ce soir) : texte gris. */
  quiet?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

/** Pilule flottante au-dessus de la carte (zone, moment, liste) : 44 pt de haut au moins, ombre douce. */
export function MapPill({ label, onPress, glyph, chevron, selected = false, quiet = false, accessibilityLabel, accessibilityHint, style }: MapPillProps) {
  const ink = selected ? color.dark : quiet ? color.mute : color.white;
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      style={[styles.pill, selected && styles.selected, style]}
    >
      <View style={styles.row}>
        {glyph ? <Glyph name={glyph} size={18} color={ink} /> : null}
        <Text variant="bodyBold" size={16} color={ink} numberOfLines={1}>
          {label}
        </Text>
        {chevron ? <Glyph name="down" size={16} color={ink} /> : null}
      </View>
    </Pressable>
  );
}

const styles = themed(() => ({
  pill: { minHeight: sizes.touch, paddingHorizontal: 14, borderRadius: radius.compact, backgroundColor: color.panel, justifyContent: 'center', ...shadow.soft },
  selected: { backgroundColor: color.accent },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
}));
