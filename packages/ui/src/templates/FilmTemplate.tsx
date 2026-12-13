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
  /** Sortie du film (1 → 0) : le film s'efface et laisse voir l'écran d'en dessous (fondu enchaîné). */
  presence: SharedValue<number>;
  /** Fondu de fin, sur l'horloge (ms) : la dernière image se fond dans l'écran d'en dessous. */
  fadeOut: { from: number; to: number };
  /** Ce que dit VoiceOver du film, en une phrase. */
  label: string;
  /** Libellé du bouton « Passer », visible dès la première image. */
  skipLabel: string;
  onSkip: () => void;
  /** Bas de l'écran (le bouton de fin), au-dessus de la zone sûre. */
  footer?: ReactNode;
  /** Espace laissé sous le bas d'écran (pt) : le bouton de fin se pose où sera celui de l'écran d'en dessous. */
  footerBelow?: number;
  /** Les éléments du film (aplats, mots, halos, minimoas), placés par l'horloge. */
  children: ReactNode;
}

/**
 * Scène plein écran d'un film d'ouverture : la nuit, les éléments du film calés sur une horloge unique, « Passer »
 * en haut à droite (44 pt au moins), un bas d'écran pour le bouton de fin. Pour VoiceOver, le film est une seule
 * image décrite par une phrase, suivie de « Passer » ; rien de l'écran d'en dessous n'est atteignable.
 */
export function FilmTemplate({ clock, presence, fadeOut, label, skipLabel, onSkip, footer, footerBelow = 0, children }: FilmTemplateProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(presence.value, 1 - clamp01((clock.value - fadeOut.from) / Math.max(1, fadeOut.to - fadeOut.from))),
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, style]} accessibilityViewIsModal>
      <FilmProvider clock={clock} width={width} height={height}>
        <View
          style={StyleSheet.absoluteFill}
          accessible
          accessibilityRole="image"
          accessibilityLabel={label}
          importantForAccessibility="yes"
        >
          <View style={styles.stage} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
            {children}
          </View>
        </View>
        {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.lg) + space.sm + footerBelow }]}>{footer}</View> : null}
        <Pressable onPress={onSkip} accessibilityRole="button" accessibilityLabel={skipLabel} style={[styles.skip, { top: insets.top + space.sm }]}>
          <Text size={15} color={color.white} variant="bodyBold">
            {skipLabel}
          </Text>
        </Pressable>
      </FilmProvider>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: color.night, zIndex: 100 },
  stage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  footer: { position: 'absolute', left: space.lg, right: space.lg, bottom: 0 },
  skip: {
    position: 'absolute',
    right: space.md,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: space.md,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(color.night, 0.45),
  },
});
