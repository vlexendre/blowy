import { useId } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

export interface HaloProps {
  /** Couleur du minimoa (`speciesHalo`) : la seule place de sa couleur à l'écran. */
  color: string;
  /** Opacité au cœur du halo (charte : 0,34 à 0,55). Défaut 0,45. */
  strength?: number;
  /** Centre du halo, en fraction de la boîte (défaut : 0,5 ; 0,42). */
  cx?: number;
  cy?: number;
  /** Rayon, en fraction de la plus grande dimension de la boîte. Défaut 0,5. */
  r?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Halo radial derrière le héros (« la nuit qui brille ») : la couleur du minimoa qui s'éteint vers la nuit, sans
 * aucun panneau. Décoratif, il remplit son parent (`absoluteFill`) et ne capte aucun toucher.
 */
export function Halo({ color, strength = 0.45, cx = 0.5, cy = 0.42, r = 0.5, style }: HaloProps) {
  const id = `halo${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx={`${cx * 100}%`} cy={`${cy * 100}%`} r={`${r * 100}%`} fx={`${cx * 100}%`} fy={`${cy * 100}%`} gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={color} stopOpacity={strength} />
            <Stop offset="0.55" stopColor={color} stopOpacity={strength * 0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
