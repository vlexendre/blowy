import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../atoms/Button';
import { Halo } from '../atoms/Halo';
import { PetImage } from '../atoms/PetImage';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { springs, useReducedMotion } from '../lib/motion';
import { Appear } from '../motion/Appear';
import { color, space, speciesHalo, themed } from '../theme';
import type { PetLook, TitleContent } from '../types';

export interface WelcomeTemplateProps {
  title: TitleContent;
  /** Sous le titre, centré (« Élève ton minimoa. Il apprend… »). */
  subtitle?: string;
  /** Le héros au centre, puis ses deux voisins (gauche, droite), plus petits. */
  pets: readonly [PetLook, PetLook, PetLook];
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
  /** Ligne sous les boutons (« Réservé aux adultes. 18 ans et plus. »). */
  note?: string;
}

/** Largeur du héros et de ses voisins (toile 900 × 1000). */
const HERO = 210;
const SIDE = 128;

/** Un minimoa qui monte du bas et se pose (rebond), décalé ; « Réduire les animations » : déjà posé. */
function Rising({ pet, size, delay, tilt, breathe }: { pet: PetLook; size: number; delay: number; tilt: number; breathe?: boolean }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(reduced ? 0 : 1);
  useEffect(() => {
    if (!reduced) y.value = withDelay(delay, withSpring(0, springs.pop));
  }, [reduced, delay, y]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - y.value * 0.9, transform: [{ translateY: y.value * 60 }, { rotate: `${tilt}deg` }] }));
  return (
    <Animated.View style={style}>
      <PetImage species={pet.species} mood="debout" size={size} animation={breathe ? 'breathe' : 'none'} />
    </Animated.View>
  );
}

/**
 * Bienvenue (W-A1) : la nuit, le halo du minimoa au centre, trois minimoas (le héros devant, deux voisins), le titre
 * en capitales centré, une phrase, « Commencer », « J’ai déjà un compte », la mention d'âge. Un héros par écran.
 */
export function WelcomeTemplate({ title, subtitle, pets, primaryLabel, onPrimary, secondaryLabel, onSecondary, note }: WelcomeTemplateProps) {
  const insets = useSafeAreaInsets();
  const [hero, left, right] = pets;
  return (
    <View style={[styles.root, { paddingTop: insets.top + space.xxl, paddingBottom: Math.max(insets.bottom, space.lg) + space.sm }]}>
      <Halo color={speciesHalo[hero.species]} cy={0.3} r={0.62} strength={0.42} />
      <View style={styles.stage} accessible accessibilityRole="image" accessibilityLabel={hero.name}>
        <View style={[styles.side, styles.left]}>
          <Rising pet={left} size={SIDE} delay={150} tilt={-6} />
        </View>
        <View style={styles.hero}>
          <Rising pet={hero} size={HERO} delay={0} tilt={0} breathe />
        </View>
        <View style={[styles.side, styles.right]}>
          <Rising pet={right} size={SIDE} delay={300} tilt={6} />
        </View>
      </View>
      <Appear delay={200} distance={14} style={styles.text}>
        <Title text={title} size={60} center />
        {subtitle ? (
          <Text size={16} center color={color.mute} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </Appear>
      <Appear delay={320} distance={14} style={styles.actions}>
        <Button label={primaryLabel} onPress={onPrimary} />
        <Pressable onPress={onSecondary} accessibilityRole="link" accessibilityLabel={secondaryLabel} style={styles.secondary}>
          <Text variant="bodyBold" size={15} color={color.white}>
            {secondaryLabel}
          </Text>
        </Pressable>
        {note ? (
          <Text size={13} center color={color.mute}>
            {note}
          </Text>
        ) : null}
      </Appear>
    </View>
  );
}

const styles = themed(() => ({
  root: { flex: 1, backgroundColor: color.night, paddingHorizontal: space.lg, justifyContent: 'space-between' },
  stage: { height: HERO / 0.9 + 10, marginBottom: -space.xl, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', marginTop: space.xl },
  hero: { zIndex: 2, marginHorizontal: -36 },
  side: { zIndex: 1, marginBottom: 6 },
  left: {},
  right: {},
  text: { gap: space.md, paddingHorizontal: space.sm },
  subtitle: { lineHeight: 22 },
  actions: { gap: space.xs, alignItems: 'stretch' },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
}));
