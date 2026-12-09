import { type StyleProp, View, type ViewStyle } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Text } from '../atoms/Text';
import { color, radius, themed } from '../theme';

export interface StatusLineProps {
  /** « Tu es partant », « Complet », « Confirmé », « Ton plan ». */
  label: string;
  /** Sans coche (« Complet »). */
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Un statut, pas un bouton : coche et libellé sur la surface secondaire, lu comme du texte (rien à toucher). */
export function StatusLine({ label, plain = false, style }: StatusLineProps) {
  return (
    <View style={[styles.row, style]} accessible accessibilityRole="text" accessibilityLabel={label}>
      {plain ? null : <Glyph name="check" size={18} />}
      <Text variant="bodyBold" size={16}>
        {label}
      </Text>
    </View>
  );
}

const styles = themed(() => ({
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: radius.button, backgroundColor: color.card, paddingHorizontal: 14 },
}));
