import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useCanvasTop } from '../lib/canvas';

export interface GlowProps {
  /** Couleur du halo (`speciesHalo`, `kit.or`…). */
  color: string;
  /** Diamètre du disque (maquette : 420 à 620). */
  size: number;
  /** Haut du disque, dans les coordonnées de la maquette (390 × 844). */
  top: number;
  /** Opacité du centre (maquette : 0,26 à 0,42). */
  opacity: number;
  /** Bord gauche ou droit du disque ; sans eux, centré. */
  left?: number;
  right?: number;
}

/**
 * Halo des maquettes W-* : `radial-gradient(closest-side, couleur, nuit transparente)` dans un disque, posé derrière
 * le héros. Décoratif, il ne capte aucun toucher.
 */
export function Glow({ color, size, top, opacity, left, right }: GlowProps) {
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const y = useCanvasTop(top);
  const horizontal = left !== undefined ? { left } : right !== undefined ? { right } : { left: '50%' as const, marginLeft: -size / 2 };
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: 'absolute', top: y, width: size, height: size }, horizontal]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
