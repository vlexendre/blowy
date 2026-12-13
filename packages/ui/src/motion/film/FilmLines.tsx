import { StyleSheet, type TextStyle, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useFilm } from './context';
import { displayType } from './display';
import { fitDisplaySize } from './fit';
import { clamp01, eased, within } from './timeline';

export interface FilmLinesProps {
  /** Lignes en capitales, posées l'une après l'autre. */
  lines: readonly string[];
  /** Première ligne à `from`, une ligne toutes les `step` ms ; tout disparaît à `to`. */
  from: number;
  step: number;
  to: number;
  color: string;
  /** Centre vertical du bloc, en fraction de la hauteur de l'écran. */
  y?: number;
  /** Largeur remplie par la plus longue ligne, en fraction de la largeur de l'écran. */
  fill?: number;
  /** Corps maximal (pt) : un mot court ne remplit pas tout. */
  max?: number;
  /** Fondu de sortie (ms) ; 0 : coupe sèche. */
  exit?: number;
  /** `poster` : chaque ligne remplit la largeur à son propre corps (un mot court devient énorme), façon affiche. */
  fit?: 'uniform' | 'poster';
}

function Line({ clock, text, start, to, exit, type }: { clock: SharedValue<number>; text: string; start: number; to: number; exit: number; type: TextStyle }) {
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    if (!within(t, start, to)) return { opacity: 0, transform: [{ scale: 1 }] };
    const u = t - start;
    const out = exit > 0 ? 1 - clamp01((t - (to - exit)) / exit) : 1;
    // Claque en place : arrive un peu trop grand, s'écrase à sa taille avec un rebond sec.
    return { opacity: out, transform: [{ scale: 1.45 - 0.45 * eased('snap', u / 300, 300) }] };
  });
  return (
    <Animated.Text numberOfLines={1} style={[type, style]}>
      {text}
    </Animated.Text>
  );
}

/** Titre qui se compose ligne à ligne, chaque ligne claquant sur un temps, tous au même corps. */
export function FilmLines({ lines, from, step, to, color, y = 0.5, fill = 0.86, max = 120, exit = 0, fit = 'uniform' }: FilmLinesProps) {
  const { clock, width, height } = useFilm();
  const uniform = fitDisplaySize(lines, { width: width * fill, max });
  const typeOf = (line: string) => displayType(fit === 'poster' ? fitDisplaySize([line], { width: width * fill, max }) : uniform, color);
  return (
    <View pointerEvents="none" style={[styles.fill, { left: -width, width: width * 3, paddingTop: Math.max(0, (y - 0.5) * 2 * height), paddingBottom: Math.max(0, (0.5 - y) * 2 * height) }]}>
      {lines.map((line, i) => (
        <Line key={i} clock={clock} text={line} start={from + i * step} to={to} exit={exit} type={typeOf(line)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
