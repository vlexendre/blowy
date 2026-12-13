import { font } from '@blowy/tokens';
import { type StyleProp, StyleSheet, type TextStyle, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useFilm } from './context';
import { balanceLines } from './fit';
import { clamp01, eased } from './timeline';

export interface FilmTextProps {
  text: string;
  /** Première lettre (ou premier mot) à `from` ; tout s'efface pour finir à `to` (ms). */
  from: number;
  to: number;
  /** Apparition lettre à lettre (`char`) ou mot à mot (`word`). */
  unit?: 'char' | 'word';
  /** Écart entre deux lettres ou deux mots (ms). */
  step?: number;
  /** Corps (pt) du texte courant de l'app. */
  size?: number;
  color: string;
  /** Centre vertical du bloc, en fraction de la hauteur de l'écran. */
  y: number;
  /** Largeur du bloc, en fraction de la largeur de l'écran (le texte passe à la ligne entre deux mots). */
  maxWidth?: number;
  /** Durée du fondu de sortie (ms) ; 0 : coupe sèche. */
  exit?: number;
}

const FADE_IN = 140;
/** Chasse moyenne du texte courant, en cadratins (sert seulement à choisir où couper les lignes). */
const BODY_EM = 0.5;


function Unit({ clock, text, start, from, to, exit, rise, style }: { clock: SharedValue<number>; text: string; start: number; from: number; to: number; exit: number; rise: number; style: StyleProp<TextStyle> }) {
  const animated = useAnimatedStyle(() => {
    const t = clock.value;
    if (t < from || t >= to) return { opacity: 0, transform: [{ translateY: rise }] };
    const p = eased('out', (t - start) / FADE_IN, FADE_IN);
    const out = exit > 0 ? 1 - clamp01((t - (to - exit)) / exit) : 1;
    return { opacity: (t >= start ? p : 0) * out, transform: [{ translateY: (1 - p) * rise }] };
  });
  return <Animated.Text style={[style, animated]}>{text}</Animated.Text>;
}

/**
 * Texte courant du film qui s'écrit lettre à lettre ou mot à mot (fondu et légère montée), centré, sur une ou
 * plusieurs lignes (jamais un mot coupé), puis s'efface.
 */
export function FilmText({ text, from, to, unit = 'word', step = 110, size = 22, color, y, maxWidth = 0.84, exit = 200 }: FilmTextProps) {
  const { clock, width, height } = useFilm();
  const lines = balanceLines(text.split(' '), Math.floor((maxWidth * width) / (size * BODY_EM)));
  const typeStyle = { fontFamily: font.bodyBold, fontSize: size, lineHeight: Math.round(size * 1.3), color };
  // L'espace entre deux mots est une marge : une espace en fin de texte disparaît sur le web.
  const gap = { marginRight: Math.round(size * 0.28) };
  let index = 0;
  return (
    <View pointerEvents="none" style={[styles.fill, { paddingTop: Math.max(0, (y - 0.5) * 2 * height), paddingBottom: Math.max(0, (0.5 - y) * 2 * height) }]}>
      {lines.map((words, l) => (
        <View key={l} style={[styles.row, { width: maxWidth * width }]}>
          {words.map((word, w) => {
            const last = w === words.length - 1;
            if (unit === 'word') {
              const start = from + index++ * step;
              return <Unit key={w} clock={clock} text={word} start={start} from={from} to={to} exit={exit} rise={8} style={last ? typeStyle : [typeStyle, gap]} />;
            }
            const chars = [...word];
            return (
              <View key={w} style={[styles.word, last ? null : gap]}>
                {chars.map((ch, c) => (
                  <Unit key={c} clock={clock} text={ch} start={from + index++ * step} from={from} to={to} exit={exit} rise={4} style={typeStyle} />
                ))}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  word: { flexDirection: 'row' },
});
