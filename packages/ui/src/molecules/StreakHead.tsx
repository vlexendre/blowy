import { View } from 'react-native';

import { IconButton } from '../atoms/IconButton';
import { Objet } from '../atoms/Objet';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { themed } from '../theme';

/** En-tête de la feuille Série : allumette 44 pt, le chiffre, « jours d’affilée », la croix sur la même ligne. */
export function StreakHead({ count, label, closeLabel, onClose }: { count: number; label: string; closeLabel: string; onClose: () => void }) {
  return (
    <View style={styles.row}>
      <Objet name="allumette" size={44} />
      <View style={styles.text} accessible accessibilityRole="header" accessibilityLabel={`${count} ${label}`}>
        <Title text={String(count)} size={34} />
        <Text variant="bodyBold" size={17} style={styles.label}>
          {label}
        </Text>
      </View>
      <IconButton glyph="close" variant="glass" label={closeLabel} onPress={onClose} />
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { flexShrink: 1 },
}));
