import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFilm } from './context';
import { displayType } from './display';
import { fitDisplaySize } from './fit';
import { eased, within } from './timeline';

export interface FilmTickerProps {
  /** Le mot répété (une ligne, en capitales). */
  text: string;
  /** Entrée à `from`, coupe sèche à `to` (ms). */
  from: number;
  to: number;
  color: string;
  /** Centre vertical de la ligne qui s'arrête, en fraction de la hauteur de l'écran. */
  y?: number;
  /** Largeur remplie, en fraction de la largeur de l'écran. */
  fill?: number;
  /** Corps maximal (pt). */
  max?: number;
  /** Opacité des lignes répétées autour de celle qui s'arrête. */
  dim?: number;
  /** Durée du défilement rapide (ms) avant que la ligne du centre se pose. */
  settle?: number;
}

/** Nombre de lignes parcourues pendant le défilement. */
const TRAVEL_ROWS = 7;

/**
 * Colonne d'affiche : le mot répété en lignes serrées qui défilent vite vers le haut, ralentissent, et posent la
 * ligne du centre (pleine) entre ses copies estompées ; puis la colonne continue de glisser doucement.
 */
export function FilmTicker({ text, from, to, color, y = 0.5, fill = 0.9, max = 200, dim = 0.22, settle = 650 }: FilmTickerProps) {
  const { clock, width, height } = useFilm();
  const size = fitDisplaySize([text], { width: width * fill, max });
  const row = Math.round(size * 0.94);
  const travel = TRAVEL_ROWS * row;
  const above = Math.ceil((y * height) / row) + 2;
  const below = Math.ceil(((1 - y) * height + travel) / row) + 2;
  const rows = above + 1 + below;
  const rest = y * height - (above + 0.5) * row;
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    if (!within(t, from, to)) return { opacity: 0, transform: [{ translateY: rest + travel }] };
    const u = t - from;
    const scroll = travel * (1 - eased('out', u / settle, settle));
    const drift = u > settle ? -((u - settle) / 1000) * row * 0.35 : 0;
    return { opacity: 1, transform: [{ translateY: rest + scroll + drift }] };
  });
  const type = displayType(size, color);
  return (
    <Animated.View pointerEvents="none" style={[styles.column, { left: -width, width: width * 3 }, style]}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.row, { height: row }]}>
          <Text numberOfLines={1} style={[type, { lineHeight: row, opacity: i === above ? 1 : dim }]}>
            {text}
          </Text>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', top: 0 },
  row: { alignItems: 'center', justifyContent: 'center' },
});
