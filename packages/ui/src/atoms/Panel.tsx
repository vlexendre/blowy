import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { type LayoutChangeEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { InkProvider } from '../lib/ink';
import { Halo } from './Halo';
import { type GradientName, gradient as gradients, onGradient, radius as radii, sceneHalo, space } from '../theme';

export interface PanelProps {
  children?: ReactNode;
  /** Dégradé vertical de `tokens.gradient`. Défaut `accent`. */
  gradient?: GradientName;
  /** Rayon (`tokens.radius`) ou valeur en points (ex. 32 pour `.panel`). */
  radius?: 'md' | 'lg' | 'xl' | number;
  /** Marge intérieure (`tokens.space`). Défaut `lg`. */
  padding?: 'none' | 'md' | 'lg' | 'xl';
  /** Laisse déborder le contenu (pet qui sort du panneau). Défaut : rogné. */
  overflow?: boolean;
  /** Encre du texte ; défaut adaptée au dégradé. */
  ink?: string;
  /** Halo du héros (couleur `speciesHalo`) ; défaut : celui de l'ancienne scène du minimoa (`sceneHalo`). `null` : aucun. */
  halo?: string | null;
  style?: StyleProp<ViewStyle>;
  onLayout?: (e: LayoutChangeEvent) => void;
}

/**
 * Grand panneau arrondi (`.panel`). « Un héros par écran » : une ancienne scène de minimoa n'est plus un aplat de
 * couleur mais la nuit et le halo du minimoa. Le texte enfant prend l'encre adaptée.
 */
export function Panel({ children, gradient = 'accent', radius = 'xl', padding = 'lg', overflow = false, ink, halo, style, onLayout }: PanelProps) {
  const r = typeof radius === 'number' ? radius : radii[radius];
  const glow = halo === undefined ? sceneHalo[gradient] : halo;
  return (
    <View style={[{ borderRadius: r }, padding === 'none' ? null : { padding: space[padding] }, !overflow && styles.clip, style]} onLayout={onLayout}>
      <LinearGradient colors={gradients[gradient]} style={[StyleSheet.absoluteFill, { borderRadius: r }]} />
      {glow ? <Halo color={glow} /> : null}
      <InkProvider value={ink ?? onGradient[gradient]}>{children}</InkProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
