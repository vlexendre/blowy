import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { FilmProvider } from '../motion/film/context';
import { clamp01 } from '../motion/film/timeline';
import { alpha, color, space } from '../theme';

export interface FilmTemplateProps {
  /** L'horloge unique du film (ms écoulées) : tous les éléments s'y calent. */
  clock: SharedValue<number>;
  /** Présence du film (1 → 0 : il s'efface d'un coup, « Passer »). */
  presence: SharedValue<number>;
  /** Le fond de nuit du film s'efface sur cet intervalle (ms) : l'écran d'en dessous apparaît à travers. */
  reveal: { from: number; to: number };
  /** « Passer » s'efface sur cet intervalle (ms) : la dernière image n'a plus que l'écran d'en dessous. */
  skipFade: { from: number; to: number };
  /** Faux : les touchers passent à l'écran d'en dessous (fin du film). */
  interactive: boolean;
  /** Ce que dit VoiceOver du film, en une phrase. */
  label: string;
  /** Libellé du bouton « Passer », visible dès la première image. */
  skipLabel: string;
  onSkip: () => void;
  /** La toile du film, placée par l'horloge. */
  children: ReactNode;
}

/**
 * Scène plein écran d'un film d'ouverture, posée par-dessus un écran : la nuit, la toile du film calée sur une horloge
 * unique, « Passer » en haut à droite (44 pt au moins). À la fin, le fond s'efface et laisse voir l'écran d'en dessous,
 * que le film a composé : retirer le film ne change rien à l'image. Pour VoiceOver, le film est une seule image
 * décrite par une phrase, suivie de « Passer ».
 */
export function FilmTemplate({ clock, presence, reveal, skipFade, interactive, label, skipLabel, onSkip, children }: FilmTemplateProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const root = useAnimatedStyle(() => ({ opacity: presence.value }));
  const night = useAnimatedStyle(() => ({ opacity: 1 - clamp01((clock.value - reveal.from) / Math.max(1, reveal.to - reveal.from)) }));
  const skip = useAnimatedStyle(() => ({ opacity: 1 - clamp01((clock.value - skipFade.from) / Math.max(1, skipFade.to - skipFade.from)) }));
  return (
    <Animated.View testID="film" style={[StyleSheet.absoluteFill, styles.root, root]} pointerEvents={interactive ? 'auto' : 'none'} accessibilityViewIsModal={interactive}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.night, night]} pointerEvents="none" />
      <FilmProvider clock={clock} width={width} height={height}>
        <View style={StyleSheet.absoluteFill} accessible={interactive} accessibilityRole="image" accessibilityLabel={label} pointerEvents="none">
          <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {children}
          </View>
        </View>
      </FilmProvider>
      <Animated.View style={[styles.skipBox, { top: insets.top + space.sm }, skip]} pointerEvents={interactive ? 'box-none' : 'none'} accessibilityElementsHidden={!interactive}>
        <Pressable onPress={onSkip} accessibilityRole="button" accessibilityLabel={skipLabel} style={styles.skip}>
          <Text size={15} color={color.white} variant="bodyBold">
            {skipLabel}
          </Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 100 },
  night: { backgroundColor: color.night },
  skipBox: { position: 'absolute', right: space.md },
  skip: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: space.md,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(color.night, 0.45),
  },
});
