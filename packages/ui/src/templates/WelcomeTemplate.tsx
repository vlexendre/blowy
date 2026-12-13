import { type ReactNode, useEffect } from 'react';
import { type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../atoms/Button';
import { Halo } from '../atoms/Halo';
import { PetImage } from '../atoms/PetImage';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { fitTitleSize, Title } from '../atoms/Title';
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
  /**
   * Entrée pilotée de l'extérieur (le film d'ouverture compose cet écran) : une progression par élément, de 0 (caché)
   * à 1 (à sa place). À 1, l'écran est exactement celui du repos. Sans elle, l'entrée habituelle.
   */
  entrance?: WelcomeEntrance;
}

/** Progressions d'entrée de la bienvenue (0 → 1 ; au-delà de 1, un ressort qui dépasse). */
export interface WelcomeEntrance {
  halo: SharedValue<number>;
  /** Héros, voisin de gauche, voisin de droite : ils montent du bas et se posent. */
  pets: readonly [SharedValue<number>, SharedValue<number>, SharedValue<number>];
  /** Mots du titre déjà posés (une ligne par mot) ; `undefined` : tout le titre. */
  titleWords?: number;
  /** Claque du titre quand une ligne se pose (0 au repos). */
  titleHit: SharedValue<number>;
  subtitle: SharedValue<number>;
  primary: SharedValue<number>;
  secondary: SharedValue<number>;
  note: SharedValue<number>;
}

/** Élément qui monte et apparaît selon `progress` ; sans progression, aucun style (le rendu habituel). */
function Entering({ progress, distance = 18, children, style }: { progress?: SharedValue<number>; distance?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const animated = useAnimatedStyle(() => {
    if (!progress) return {};
    const p = progress.value;
    return { opacity: Math.min(1, Math.max(0, p)), transform: [{ translateY: (1 - p) * distance }] };
  });
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Largeur du héros et de ses voisins (toile 900 × 1000). */
const HERO = 210;
const SIDE = 128;

/** Un minimoa qui monte du bas et se pose (rebond), décalé ; « Réduire les animations » : déjà posé. */
function Rising({ pet, size, delay, tilt, breathe, progress }: { pet: PetLook; size: number; delay: number; tilt: number; breathe?: boolean; progress?: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(reduced || progress ? 0 : 1);
  useEffect(() => {
    if (!reduced && !progress) y.value = withDelay(delay, withSpring(0, springs.pop));
  }, [reduced, delay, y, progress]);
  // Entrée pilotée : même mouvement, réglé par la progression (au repos, la même image).
  const style = useAnimatedStyle(() => {
    if (progress) {
      const p = progress.value;
      return { opacity: Math.min(1, Math.max(0, p * 1.5)), transform: [{ translateY: (1 - p) * 140 }, { rotate: `${tilt}deg` }] };
    }
    return { opacity: 1 - y.value * 0.9, transform: [{ translateY: y.value * 60 }, { rotate: `${tilt}deg` }] };
  });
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
export function WelcomeTemplate({ title, subtitle, pets, primaryLabel, onPrimary, secondaryLabel, onSecondary, note, entrance }: WelcomeTemplateProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [hero, left, right] = pets;
  // Un mot ne se coupe jamais (« ENTREMETTEUR ») : le corps du titre suit la largeur, 60 au plus.
  const titleSize = fitTitleSize(title, 60, width - 2 * (space.lg + space.sm));
  const halo = useAnimatedStyle(() => (entrance ? { opacity: Math.min(1, Math.max(0, entrance.halo.value)) } : {}));
  const titleHit = useAnimatedStyle(() => {
    if (!entrance) return {};
    const k = entrance.titleHit.value;
    return { transform: [{ scaleX: 1 + 0.05 * k }, { scaleY: 1 - 0.05 * k }] };
  });
  return (
    <View style={[styles.root, { paddingTop: insets.top + space.xxl, paddingBottom: Math.max(insets.bottom, space.lg) + space.sm }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, halo]}>
        <Halo color={speciesHalo[hero.species]} cy={0.3} r={0.62} strength={0.42} />
      </Animated.View>
      <View style={styles.stage} accessible accessibilityRole="image" accessibilityLabel={hero.name}>
        <View style={[styles.side, styles.left]}>
          <Rising pet={left} size={SIDE} delay={150} tilt={-6} progress={entrance?.pets[1]} />
        </View>
        <View style={styles.hero}>
          <Rising pet={hero} size={HERO} delay={0} tilt={0} breathe progress={entrance?.pets[0]} />
        </View>
        <View style={[styles.side, styles.right]}>
          <Rising pet={right} size={SIDE} delay={300} tilt={6} progress={entrance?.pets[2]} />
        </View>
      </View>
      <Appear delay={200} distance={14} style={styles.text}>
        <Animated.View style={titleHit}>
          <Title text={title} size={titleSize} center reveal={entrance?.titleWords} />
        </Animated.View>
        {subtitle ? (
          <Entering progress={entrance?.subtitle}>
            <Text size={16} center color={color.mute} style={styles.subtitle}>
              {subtitle}
            </Text>
          </Entering>
        ) : null}
      </Appear>
      <Appear delay={320} distance={14} style={styles.actions}>
        <Entering progress={entrance?.primary} distance={40}>
          <Button label={primaryLabel} onPress={onPrimary} />
        </Entering>
        <Entering progress={entrance?.secondary}>
          <Pressable onPress={onSecondary} accessibilityRole="link" accessibilityLabel={secondaryLabel} style={styles.secondary}>
            <Text variant="bodyBold" size={15} color={color.white}>
              {secondaryLabel}
            </Text>
          </Pressable>
        </Entering>
        {note ? (
          <Entering progress={entrance?.note}>
            <Text size={13} center color={color.mute}>
              {note}
            </Text>
          </Entering>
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
