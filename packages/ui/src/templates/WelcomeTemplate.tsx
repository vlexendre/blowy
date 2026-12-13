import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { Text as RNText, StyleSheet, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { CtaButton } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { titleText } from '../lib/canvas';
import type { PetLook, TitleContent } from '../types';
import { Canvas } from './Canvas';

export interface WelcomeTemplateProps {
  title: TitleContent;
  /** Sous le titre, centré (« Élève ton minimoa. Il apprend… »). */
  subtitle?: string;
  /** Le héros au centre, puis ses deux voisins (gauche, droite). */
  pets: readonly [PetLook, PetLook, PetLook];
  primaryLabel: string;
  onPrimary: () => void;
  /** Reconnexion (« J’ai déjà un compte ») : seul ajout à la maquette, un lien texte sous la mention d'âge. */
  secondaryLabel: string;
  onSecondary: () => void;
  /** Ligne sous le bouton (« Réservé aux adultes. 18 ans et plus. »). */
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
  /** Héros, voisin de gauche, voisin de droite : ils arrivent et se posent. */
  pets: readonly [SharedValue<number>, SharedValue<number>, SharedValue<number>];
  /**
   * Où chaque minimoa part (décalage en pt depuis sa place, à progression 0) : le film les fait sortir de la lumière de
   * la rencontre. Sans lui, ils montent du bas.
   */
  petsFrom?: readonly [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  /** Mots du titre déjà posés (ligne à ligne) ; `undefined` : tout le titre. */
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

/** Un minimoa du trio : à progression 0, à `from` (décalage), petit ; à 1, à sa place exacte. */
function Arriving({ progress, from, children }: { progress?: SharedValue<number>; from?: { x: number; y: number }; children: ReactNode }) {
  const animated = useAnimatedStyle(() => {
    if (!progress) return {};
    const p = progress.value;
    const k = 1 - p;
    const o = from ?? { x: 0, y: 140 };
    return { opacity: Math.min(1, Math.max(0, p * 2.2)), transform: [{ translateX: k * o.x }, { translateY: k * o.y }, { scale: 0.35 + 0.65 * p }] };
  });
  return <Animated.View style={animated}>{children}</Animated.View>;
}

/** Titre écrit ligne à ligne : les mots pas encore posés gardent leur place, en encre transparente. */
function titleChildren(text: string, words: number | undefined): ReactNode {
  if (words === undefined) return text;
  return text.split(' ').map((w, i, all) => (
    <RNText key={i} style={i >= words ? styles.hidden : null}>
      {i < all.length - 1 ? `${w} ` : w}
    </RNText>
  ));
}

/**
 * Bienvenue (W-A1), au point près : halo lime de 620 pt, Suzie, Nino et Pia (120, 210, 120 de large) posés à 150 pt,
 * le titre de 42 pt à 456, la promesse, « Commencer » à 40 pt du bas et la mention d'âge.
 */
export function WelcomeTemplate({ title, subtitle, pets, primaryLabel, onPrimary, secondaryLabel, onSecondary, note, entrance }: WelcomeTemplateProps) {
  const [hero, left, right] = pets;
  const halo = useAnimatedStyle(() => (entrance ? { opacity: Math.min(1, Math.max(0, entrance.halo.value)) } : {}));
  const titleHit = useAnimatedStyle(() => {
    if (!entrance) return {};
    const k = entrance.titleHit.value;
    return { transform: [{ scaleX: 1 + 0.05 * k }, { scaleY: 1 - 0.05 * k }] };
  });
  return (
    <Canvas>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, halo]}>
        <Glow color={kit.lime} size={620} top={150} opacity={0.36} />
      </Animated.View>
      <At top={150} center row>
        <View accessible accessibilityRole="image" accessibilityLabel={`${left.name}, ${hero.name}, ${right.name}`} style={styles.trio}>
          <View style={styles.left}>
            <Arriving progress={entrance?.pets[1]} from={entrance?.petsFrom?.[1]}>
              <Figure species={left.species} w={120} h={158} rotate={-6} opacity={0.9} />
            </Arriving>
          </View>
          <View style={styles.hero}>
            <Arriving progress={entrance?.pets[0]} from={entrance?.petsFrom?.[0]}>
              <Figure species={hero.species} w={210} h={270} animated />
            </Arriving>
          </View>
          <View style={styles.right}>
            <Arriving progress={entrance?.pets[2]} from={entrance?.petsFrom?.[2]}>
              <Figure species={right.species} w={120} h={140} rotate={6} opacity={0.9} />
            </Arriving>
          </View>
        </View>
      </At>
      <At top={456} left={24} right={24} gap={14}>
        <Appear delay={150} distance={12} style={styles.text}>
          <Animated.View style={titleHit}>
            <Typo size={42} weight="display" upper center leading={0.95} accessibilityRole="header" accessibilityLabel={titleText(title)}>
              {titleChildren(titleText(title), entrance?.titleWords)}
            </Typo>
          </Animated.View>
          {subtitle ? (
            <Entering progress={entrance?.subtitle}>
              <Typo size={16} leading={1.45} color={kit.texte2} center>
                {subtitle}
              </Typo>
            </Entering>
          ) : null}
        </Appear>
      </At>
      <At bottom={40} left={16} right={16}>
        <Entering progress={entrance?.primary} distance={40}>
          <CtaButton label={primaryLabel} onPress={onPrimary} />
        </Entering>
        {note ? (
          <Entering progress={entrance?.note}>
            <Typo size={13} color={kit.texte2} center style={styles.note}>
              {note}
            </Typo>
          </Entering>
        ) : null}
      </At>
      <At bottom={4} left={16} right={16} style={styles.center}>
        <Entering progress={entrance?.secondary}>
          <Pressable onPress={onSecondary} accessibilityRole="link" accessibilityLabel={secondaryLabel} hitSlop={{ top: 6, bottom: 6 }} style={styles.secondary}>
            <Typo size={13} weight={600} color={kit.blanc} center>
              {secondaryLabel}
            </Typo>
          </Pressable>
        </Entering>
      </At>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  trio: { flexDirection: 'row', alignItems: 'flex-end' },
  left: { marginRight: -26 },
  hero: { zIndex: 1 },
  right: { marginLeft: -26 },
  text: { gap: 14 },
  note: { marginTop: 10 },
  center: { alignItems: 'center' },
  secondary: { minHeight: 30, minWidth: 160, justifyContent: 'center' },
  hidden: { color: 'transparent' },
});
