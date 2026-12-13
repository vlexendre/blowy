import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { Halo } from '../../atoms/Halo';
import { useFilm } from './context';
import { placeAt } from './place';
import { beat, type FilmTrack } from './timeline';

export interface FilmGlowProps {
  /** `dot` : point plein (le point du lancement) ; `halo` : lueur radiale qui s'éteint vers la nuit. */
  kind: 'dot' | 'halo';
  color: string;
  /** Diamètre à l'échelle 1 : en points pour un point, en fraction de la largeur de l'écran pour un halo. */
  size: number;
  /** Centre, échelle, opacité dans le temps. */
  track: FilmTrack;
  /** Battement (échelle +`amount` sur chaque temps entre `from` et `to`). */
  pulse?: { from: number; to: number; every: number; amount: number };
  /** Opacité au cœur du halo (défaut 0,6). */
  strength?: number;
}

/** Point ou halo placé dans la scène, qui grossit, glisse et pulse au rythme de l'horloge du film. */
export function FilmGlow({ kind, color, size, track, pulse, strength = 0.6 }: FilmGlowProps) {
  const { clock, width, height } = useFilm();
  const d = kind === 'dot' ? size : size * width;
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    const p = placeAt(t, track, width, height);
    const bump = pulse ? beat(t, pulse.from, pulse.to, pulse.every) * pulse.amount : 0;
    return {
      opacity: p.o,
      transform: [{ translateX: p.x - d / 2 }, { translateY: p.y - d / 2 }, { scale: p.s * (1 + bump) }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.box, { width: d, height: d }, style]}>
      {kind === 'dot' ? <View style={[styles.dot, { borderRadius: d / 2, backgroundColor: color }]} /> : <Halo color={color} cx={0.5} cy={0.5} r={0.5} strength={strength} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0 },
  dot: { flex: 1 },
});
