import { Image } from 'expo-image';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { type ObjetName, objetImage } from '../assets/objets';
import { useLoop } from '../lib/motion';
import { alpha, shadow } from '../theme';

export interface ObjetProps {
  name: ObjetName;
  /** Côté en points (l'objet est centré dans ce carré, sur sa boîte visible). Défaut 32. */
  size?: number;
  /** Ombre très douce sous l'objet. Défaut : oui. */
  shadowed?: boolean;
  /** Léger flottement (−4 pt, cycle de 4 s), coupé par « Réduire les animations ». Défaut : non. */
  float?: boolean;
  /** Libellé lu ; sans libellé, l'objet est décoratif (caché à VoiceOver). */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Amplitude et demi-cycle du flottement (§9.16 : −4 px sur 4 s). */
const FLOAT_PX = 4;
const FLOAT_HALF_MS = 2000;

/** Ombre portée qui suit la silhouette : `drop-shadow` sur le web et Android, ombre du calque sur iOS. */
function dropShadow(size: number): ViewStyle {
  const o = shadow.object;
  const blur = Math.max(2, Math.round(size * 0.08));
  const y = Math.max(1, Math.round(size * 0.05));
  if (Platform.OS === 'ios') return { ...o, shadowRadius: blur, shadowOffset: { width: 0, height: y } };
  const tint = alpha(o.shadowColor, o.shadowOpacity);
  return { filter: `drop-shadow(0px ${y}px ${blur}px ${tint})` } as ViewStyle;
}

/**
 * Objet réel de la marque (§9.16) : photo détourée, centrée dans son carré, ombre très douce, flottement facultatif.
 * Les pictos de navigation restent au trait (`Glyph`).
 */
export function Objet({ name, size = 32, shadowed = true, float = false, accessibilityLabel, style }: ObjetProps) {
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
      style={[{ width: size, height: size }, shadowed ? dropShadow(size) : null, float ? lift : null, style]}
    >
      <Image source={objetImage(name)} contentFit="contain" style={{ width: size, height: size }} />
    </Animated.View>
  );
}
