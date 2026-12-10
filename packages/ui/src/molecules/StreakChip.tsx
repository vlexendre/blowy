import { type StyleProp, View, type ViewStyle } from 'react-native';

import { Objet } from '../atoms/Objet';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, size, themed } from '../theme';

export interface StreakChipProps {
  /** « 12 jours d’affilée ». */
  label: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Puce discrète de la série (V7-Accueil `.puce-jours`) : 28 pt visibles (surface, rayon 8, allumette 20 pt et le
 * nombre de jours) dans une cible de 44 pt. Jamais de perte affichée.
 */
export function StreakChip({ label, accessibilityLabel, onPress, style }: StreakChipProps) {
  const chip = (
    <View style={styles.chip}>
      <Objet name="allumette" size={20} shadowed={false} />
      <Text variant="bodyBold" size={13} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel ?? label} style={[styles.target, style]}>
        {chip}
      </View>
    );
  }
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} scaleTo={0.96} style={[styles.target, style]}>
      {chip}
    </Pressable>
  );
}

const styles = themed(() => ({
  target: { minHeight: size.touch, justifyContent: 'center' },
  chip: { height: 28, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 5, paddingRight: 10, borderRadius: 8, backgroundColor: color.card },
}));
