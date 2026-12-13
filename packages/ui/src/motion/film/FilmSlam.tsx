import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useFilm } from './context';
import { displayType } from './display';
import { fitDisplaySize } from './fit';
import { clamp01, eased, within, wobble } from './timeline';

export interface FilmSlamProps {
  /** Une ligne, en capitales. */
  text: string;
  /** Entrée à `from`, coupe sèche à `to` (ms). */
  from: number;
  to: number;
  /**
   * `crush` : le mot fonce vers l'écran et s'écrase en place ; `swipe` : il entre par le côté, étiré et penché par la
   * vitesse (flou de vitesse simulé, deux échos qui traînent), puis se pose en ressort.
   */
  entry: 'crush' | 'swipe';
  color: string;
  /** Centre vertical, en fraction de la hauteur de l'écran. */
  y?: number;
  /** Largeur remplie, en fraction de la largeur de l'écran. */
  fill?: number;
  /** Corps maximal (pt). */
  max?: number;
}

/** Position horizontale (pt) d'un mot qui entre par la droite, `u` ms après son entrée. */
function swipeX(u: number, width: number): number {
  'worklet';
  return width * 1.15 * (1 - eased('snap', u / 420, 420));
}

function SlamLayer({ clock, from, to, entry, width, ghost, children }: { clock: SharedValue<number>; from: number; to: number; entry: 'crush' | 'swipe'; width: number; ghost: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    if (!within(t, from, to)) return { opacity: 0, transform: [{ scale: 1 }] };
    const u = t - from;
    if (entry === 'crush') {
      if (ghost > 0) return { opacity: 0, transform: [{ scale: 1 }] };
      // Il fonce (accélère), s'écrase à 150 ms, rebondit, puis grossit très lentement jusqu'à la coupe.
      const rush = u < 150 ? 1 + 2.2 * (1 - eased('in', u / 150, 150)) : 1;
      const hit = u >= 150 ? 0.11 * wobble(u - 150, 210, 95) : 0;
      const drift = 1 + 0.045 * clamp01((u - 150) / 1000);
      return {
        opacity: clamp01(u / 50 + 0.35),
        transform: [{ scale: rush * drift }, { scaleX: 1 + hit }, { scaleY: 1 - hit }],
      };
    }
    const x = swipeX(u, width);
    const speed = Math.abs(x - swipeX(u - 16, width)) / 16;
    const blur = Math.min(1, speed / 6);
    const trail = ghost * speed * 26;
    return {
      opacity: ghost === 0 ? 1 : (ghost === 1 ? 0.32 : 0.14) * blur,
      transform: [{ translateX: x + trail }, { skewX: `${-14 * blur}deg` }, { scaleX: 1 + 0.9 * blur }, { scale: 1 + 0.03 * clamp01((u - 420) / 900) }],
    };
  });
  return <Animated.View style={[StyleSheet.absoluteFill, styles.center, style]}>{children}</Animated.View>;
}

/** Mot qui claque plein écran, sa taille calculée pour remplir la largeur (toutes les langues). */
export function FilmSlam({ text, from, to, entry, color, y = 0.5, fill = 0.9, max = 220 }: FilmSlamProps) {
  const { clock, width, height } = useFilm();
  const size = fitDisplaySize([text], { width: width * fill, max });
  const line = Math.round(size * 1.02);
  const top = y * height - line / 2;
  // Échos derrière (le flou de vitesse), puis le mot.
  return (
    <View pointerEvents="none" style={[styles.band, { top, height: line, left: -width, width: width * 3 }]}>
      {[2, 1, 0].map((ghost) => (
        <SlamLayer key={ghost} clock={clock} from={from} to={to} entry={entry} width={width} ghost={ghost}>
          <Animated.Text numberOfLines={1} style={displayType(size, color)}>
            {text}
          </Animated.Text>
        </SlamLayer>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
