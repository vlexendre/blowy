import type { ReactNode } from 'react';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFilm } from './context';
import { clamp01, eased } from './timeline';

export interface FilmRiseProps {
  /** Instant où l'élément monte (ms). */
  from: number;
  /** Distance parcourue (pt). */
  distance?: number;
  /** Touchable et atteignable par VoiceOver seulement une fois monté. */
  interactive?: boolean;
  children: ReactNode;
}

/** Un élément d'interface (le bouton de fin) qui monte du bas en ressort à l'instant voulu ; inerte avant. */
export function FilmRise({ from, distance = 90, interactive = true, children }: FilmRiseProps) {
  const { clock } = useFilm();
  const style = useAnimatedStyle(() => {
    const u = clock.value - from;
    if (u < 0) return { opacity: 0, transform: [{ translateY: distance }] };
    return { opacity: clamp01(u / 160), transform: [{ translateY: distance * (1 - eased('spring', u / 700, 700)) }] };
  });
  return (
    <Animated.View style={style} pointerEvents={interactive ? 'auto' : 'none'} accessibilityElementsHidden={!interactive} importantForAccessibility={interactive ? 'auto' : 'no-hide-descendants'}>
      {children}
    </Animated.View>
  );
}
