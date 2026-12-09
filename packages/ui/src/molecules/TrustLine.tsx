import { View } from 'react-native';

import { Glyph, type GlyphName } from '../atoms/Glyph';
import { Text } from '../atoms/Text';
import { color, themed } from '../theme';

export interface TrustLineProps {
  text: string;
  /** Picto au trait (défaut : bouclier). */
  glyph?: GlyphName;
}

/** Une phrase de confiance (« Lieu public. Jamais une femme seule à la table. ») : jamais tronquée, elle passe à la ligne. */
export function TrustLine({ text, glyph = 'shield' }: TrustLineProps) {
  return (
    <View style={styles.row}>
      <Glyph name={glyph} size={18} color={color.mute} />
      <Text size={15} muted style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  text: { flex: 1 },
}));
