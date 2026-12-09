import { View } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { Glyph } from '../atoms/Glyph';
import { Objet } from '../atoms/Objet';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, inner, radius, themed } from '../theme';

export interface PlaceRowProps {
  /** « Le Petit Zinc · Bar ». */
  title: string;
  /** « Dans ton quartier » (bande, jamais de distance exacte). */
  subtitle: string;
  objet: ObjetName;
  /** « Confirmé dès 3 » (lieu ouvert ou en plein air). */
  note?: string | null;
  onPress: () => void;
  accessibilityLabel?: string;
}

/** Un lieu de la liste (V7-Poser `lieux`) : son objet, son nom et son type, sa bande de distance, un chevron. */
export function PlaceRow({ title, subtitle, objet, note, onPress, accessibilityLabel }: PlaceRowProps) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel ?? `${title}. ${subtitle}${note ? `. ${note}` : ''}`} style={styles.row}>
      <View style={styles.thumb}>
        <Objet name={objet} size={44} />
      </View>
      <View style={styles.body}>
        <Text variant="bodyBold" size={17} numberOfLines={2}>
          {title}
        </Text>
        <Text size={15} muted numberOfLines={1}>
          {subtitle}
        </Text>
        {note ? (
          <View style={styles.note}>
            <Glyph name="people" size={15} />
            <Text variant="bodyBold" size={14}>
              {note}
            </Text>
          </View>
        ) : null}
      </View>
      <Glyph name="chevron" size={16} color={color.mute} />
    </Pressable>
  );
}

const PAD = 10;
const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: PAD, borderRadius: radius.compact, backgroundColor: color.card },
  thumb: { width: 52, height: 52, borderRadius: inner(radius.compact, PAD), alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
}));
