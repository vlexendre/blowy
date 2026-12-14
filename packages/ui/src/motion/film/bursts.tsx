import { View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { span } from './stars';

export interface SparksProps {
  clock: SharedValue<number>;
  /** Instants des éclats (un jaillissement par instant). */
  at: readonly number[];
  /** Centre, en points depuis le coin haut gauche du conteneur. */
  x: number;
  y: number;
  color: string;
  /** Nombre d'éclats par jaillissement, portée (pt) et durée (ms). */
  count?: number;
  reach?: number;
  duration?: number;
  /** Taille d'un éclat (pt). */
  size?: number;
}

function Spark({ clock, at, x, y, color, angle, reach, duration, size }: { clock: SharedValue<number>; at: readonly number[]; x: number; y: number; color: string; angle: number; reach: number; duration: number; size: number }) {
  const style = useAnimatedStyle(() => {
    let p = -1;
    for (let i = 0; i < at.length; i++) {
      const q = span(clock.value, at[i]!, at[i]! + duration);
      if (clock.value >= at[i]! && q < 1) p = q;
    }
    if (p < 0) return { opacity: 0 };
    const d = reach * (1 - Math.pow(1 - p, 3));
    const fall = 26 * p * p;
    return {
      opacity: 1 - p,
      transform: [{ translateX: x + Math.cos(angle) * d - size / 2 }, { translateY: y + Math.sin(angle) * d + fall - size / 2 }, { scale: 1 - 0.6 * p }, { rotate: `${45 + p * 120}deg` }],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size * 0.2, backgroundColor: color }, style]} />;
}

/** Éclats : de petits losanges de lumière qui partent en étoile d'un point et retombent en s'éteignant. */
export function Sparks({ clock, at, x, y, color, count = 8, reach = 54, duration = 460, size = 7 }: SparksProps) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
      {Array.from({ length: count }, (_, i) => (
        <Spark key={i} clock={clock} at={at} x={x} y={y} color={color} angle={(i / count) * Math.PI * 2 + (i % 2) * 0.3} reach={reach * (0.7 + (i % 3) * 0.2)} duration={duration} size={size * (i % 2 ? 0.7 : 1)} />
      ))}
    </View>
  );
}

export interface ShockRingProps {
  clock: SharedValue<number>;
  at: readonly number[];
  x: number;
  y: number;
  color: string;
  /** Rayon final (pt) et durée (ms). */
  radius?: number;
  duration?: number;
}

/** Onde : un anneau qui part d'un point et s'élargit en s'effaçant (un par instant). */
export function ShockRing({ clock, at, x, y, color, radius = 70, duration = 480 }: ShockRingProps) {
  const style = useAnimatedStyle(() => {
    let p = -1;
    for (let i = 0; i < at.length; i++) {
      const q = span(clock.value, at[i]!, at[i]! + duration);
      if (clock.value >= at[i]! && q < 1) p = q;
    }
    if (p < 0) return { opacity: 0 };
    return { opacity: 0.9 * (1 - p), transform: [{ scale: 0.15 + (1 - Math.pow(1 - p, 3)) * 0.85 }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - radius, top: y - radius, width: radius * 2, height: radius * 2, borderRadius: radius, borderWidth: 3, borderColor: color }, style]}
    />
  );
}
