import { Image } from 'expo-image';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { type VerreName, verreImage } from '../assets/verre';
import { useLoop } from '../lib/motion';

export interface VerreProps {
  name: VerreName;
  /** Côté en points (l'objet est centré dans ce carré). Défaut 30 (onglet). */
  size?: number;
  /** Opacité (0,75 pour un onglet au repos, charte). Défaut 1. */
  dim?: boolean;
  /** Léger flottement (−4 pt, cycle de 4 s), coupé par « Réduire les animations ». Défaut : non. */
  float?: boolean;
  /** Libellé lu ; sans libellé, l'objet est décoratif (caché à VoiceOver). */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const FLOAT_PX = 4;
const FLOAT_HALF_MS = 2000;

/**
 * Objet de verre (charte « la nuit qui brille ») : l'icône d'un onglet ou d'une action. Il brille par lui-même : pas
 * d'ombre portée, pas de trait à côté.
 */
export function Verre({ name, size = 30, dim = false, float = false, accessibilityLabel, style }: VerreProps) {
  const t = useLoop(FLOAT_HALF_MS, float);
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -FLOAT_PX * t.value }] }));
  return (
    <Animated.View
      accessible={!!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      pointerEvents="none"
      style={[{ width: size, height: size, opacity: dim ? 0.75 : 1 }, float ? lift : null, style]}
    >
      <Image source={verreImage(name)} contentFit="contain" style={{ width: size, height: size }} />
    </Animated.View>
  );
}
