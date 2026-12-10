import { View } from 'react-native';

import { IconButton } from '../atoms/IconButton';
import { Text } from '../atoms/Text';
import { themed } from '../theme';

export interface StepperProps {
  /** Ce qui s'affiche entre les deux boutons (« 6 places, toi compris »). */
  label: string;
  onLess: () => void;
  onMore: () => void;
  lessLabel: string;
  moreLabel: string;
  canLess: boolean;
  canMore: boolean;
}

/** Moins / valeur / plus, cibles de 44 pt ; VoiceOver lit la valeur puis chaque bouton. */
export function Stepper({ label, onLess, onMore, lessLabel, moreLabel, canLess, canMore }: StepperProps) {
  return (
    <View style={styles.row}>
      <IconButton glyph="minus" variant="white" label={lessLabel} onPress={onLess} disabled={!canLess} />
      <Text variant="bodyBold" size={18} center style={styles.value}>
        {label}
      </Text>
      <IconButton glyph="plus" variant="white" label={moreLabel} onPress={onMore} disabled={!canMore} />
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  value: { flex: 1 },
}));
