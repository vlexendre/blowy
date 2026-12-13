import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFilm } from './context';
import { within } from './timeline';

export interface FilmFloodProps {
  /** Début et fin (ms) : entrée et sortie en coupe sèche. */
  from: number;
  to: number;
  color: string;
}

/** Aplat de couleur plein écran, en coupe sèche (jamais plus de trois changements par seconde : la partition le vérifie). */
export function FilmFlood({ from, to, color }: FilmFloodProps) {
  const { clock } = useFilm();
  const style = useAnimatedStyle(() => ({ opacity: within(clock.value, from, to) ? 1 : 0 }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color }, style]} />;
}
