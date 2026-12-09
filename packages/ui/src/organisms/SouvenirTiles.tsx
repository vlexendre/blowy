import { View } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { Objet } from '../atoms/Objet';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, radius, themed } from '../theme';

export interface SouvenirTile {
  key: string;
  /** Objet du type de lieu. */
  objet: ObjetName;
  /** « Bar », « Café-jeux ». */
  kind: string;
  /** « Jeu. 4 mars ». */
  date: string;
  onPress: () => void;
  accessibilityLabel: string;
}

export interface SouvenirTilesProps {
  /** « Tes souvenirs ». */
  title: string;
  items: readonly SouvenirTile[];
}

/** « Tes souvenirs » (V7-Moi) : trois vignettes droites (objet du lieu, type, date), chacune ouvre son souvenir. */
export function SouvenirTiles({ title, items }: SouvenirTilesProps) {
  return (
    <View style={styles.root}>
      <Text variant="bodyBold" size={20} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.row}>
        {items.map((s) => (
          <Pressable key={s.key} onPress={s.onPress} accessibilityRole="button" accessibilityLabel={s.accessibilityLabel} style={styles.tile}>
            <Objet name={s.objet} size={44} />
            <Text variant="bodyBold" size={16} numberOfLines={2}>
              {s.kind}
            </Text>
            <Text size={14} muted>
              {s.date}
            </Text>
          </Pressable>
        ))}
        {/* Moins de trois : les vignettes gardent leur largeur. */}
        {Array.from({ length: Math.max(0, 3 - items.length) }, (_, i) => (
          <View key={`vide-${i}`} style={styles.spacer} />
        ))}
      </View>
    </View>
  );
}

const PAD = 12;
const styles = themed(() => ({
  root: { gap: 12 },
  row: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, flexBasis: 0, minHeight: 112, padding: PAD, gap: 4, borderRadius: radius.compact, backgroundColor: color.card },
  spacer: { flex: 1, flexBasis: 0 },
}));
