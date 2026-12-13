import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useCanvasBottom, useCanvasTop } from '../lib/canvas';

export interface AtProps {
  children?: ReactNode;
  /** Position dans les coordonnées de la maquette (390 × 844) ; `top` et `bottom` suivent la marge du téléphone. */
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  width?: number;
  height?: number;
  /** Centré horizontalement (bloc `left: 0; right: 0; display: flex; justify-content: center`). */
  center?: boolean;
  /** Espace entre les enfants (colonne). */
  gap?: number;
  row?: boolean;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only';
}

/** Un bloc posé aux coordonnées d'une maquette W-* (`position: absolute`). */
export function At({ children, top, bottom, left, right, width, height, center, gap, row, style, pointerEvents }: AtProps) {
  const t = useCanvasTop(top ?? 0);
  const b = useCanvasBottom(bottom ?? 0);
  return (
    <View
      pointerEvents={pointerEvents ?? 'box-none'}
      style={[
        { position: 'absolute', gap },
        top !== undefined ? { top: t } : null,
        bottom !== undefined ? { bottom: b } : null,
        center ? { left: 0, right: 0, alignItems: 'center' } : { left, right },
        width !== undefined ? { width } : null,
        height !== undefined ? { height } : null,
        row ? { flexDirection: 'row', alignItems: 'flex-end', justifyContent: center ? 'center' : undefined } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}
