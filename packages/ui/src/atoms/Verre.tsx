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

/**
 * Taille et décalage vertical de chaque objet par rapport à son image dans les maquettes W-* (mesurés sur la partie
 * éclairée du verre) : l'objet de l'app, rendu dans le même carré, y prend la même place.
 */
const FIT: Record<VerreName, readonly [number, number]> = {
  balle: [0.99, 0.043],
  bol: [1.07, 0.054],
  bulle: [1.04, 0.04],
  cadenas: [0.84, -0.039],
  casque: [0.92, -0.012],
  casquette: [0.99, 0.018],
  coeur: [0.97, 0.038],
  couronne: [0.88, -0.009],
  etoile: [0.87, -0.01],
  flamme: [0.89, -0.01],
  lune: [0.875, -0.055],
  lunettes: [0.96, 0.023],
  main: [0.89, -0.064],
  maison: [0.95, -0.058],
  repere: [0.87, -0.05],
  trophee: [0.955, 0.007],
};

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
      <Image
        source={verreImage(name)}
        contentFit="contain"
        style={{ width: size * FIT[name][0], height: size * FIT[name][0], marginLeft: (size * (1 - FIT[name][0])) / 2, marginTop: (size * (1 - FIT[name][0])) / 2 + size * FIT[name][1] }}
      />
    </Animated.View>
  );
}
