import type { Mood, Species } from '@blowy/domain';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type PetPose, petImage, RENDER_RATIO } from '../assets/pets';
import type { GlyphName } from '../atoms/Glyph';
import { ease, springs, useReducedMotion } from '../lib/motion';
import { isOverlayOpen } from '../lib/overlay';
import { ITEM_HEIGHT, TabBarItem } from '../molecules/TabBarItem';
import { useIndicator, useIndicatorStyle } from '../motion/indicator';
import { claimTabPeek } from '../motion/pets/peekBudget';
import { radius, shadow, space, theme, veil, themed } from '../theme';

export interface BottomTabItem<K extends string = string> {
  key: K;
  label: string;
  glyph: GlyphName;
  badge?: number;
  /** Ce que VoiceOver lit, pastille comprise (« Chats, 3 non lus ») ; par défaut, le libellé. */
  accessibilityLabel?: string;
}

export interface BottomTabBarProps<K extends string = string> {
  /** Les 4 onglets, chacun avec son libellé visible : Minimoa · Quartier · Chats · Moi. */
  items: readonly BottomTabItem<K>[];
  activeKey: K;
  onPress: (key: K) => void;
  onLongPress?: (key: K) => void;
  /** Flotte au-dessus du contenu (défaut) ou s'empile en bas. */
  floating?: boolean;
  /**
   * De temps en temps (rarement : environ un changement d'onglet sur dix, jamais deux fois en 3 min, jamais au
   * lancement ; voir `peekBudget`), ce pet passe la tête au-dessus de l'onglet choisi (décoratif). `seed` : id du pet.
   * Ne le passer que quand la barre est visible (écran à onglets au premier plan).
   */
  peek?: { species: Species; mood?: Mood | PetPose; seed?: string };
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** `.ada-onglets` : onglets de 54 (pictogramme + libellé) + 2 × 6 de marge intérieure + 2 × 1 de bordure. */
const PAD = 6;
const GAP = 4;
const BAR_HEIGHT = ITEM_HEIGHT + 2 * PAD + 2;
const PEEK = 52;
/** Marge latérale de la barre. */
const SIDE = 14;

/** Petite tête qui passe au-dessus de la barre, au-dessus de l'onglet choisi, puis replonge. */
function TabPeek({
  species,
  mood = 'joie',
  index,
  step,
  offset,
  show,
}: {
  species: Species;
  mood?: Mood | PetPose;
  index: number;
  step: number;
  offset: number;
  show: number;
}) {
  const p = useSharedValue(0);
  const h = PEEK / RENDER_RATIO;
  useEffect(() => {
    if (!show) return;
    p.value = 0;
    // Monte vite en dépassant un peu (ressort), reste un instant, replonge.
    p.value = withSequence(
      withSpring(1, { ...springs.pop, damping: 11 }),
      withDelay(450, withTiming(0, { duration: 170, easing: ease.in })),
    );
  }, [show, p]);
  // Haut du dessin à 17 % du buste ; on en montre la moitié (jusqu'aux yeux).
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: h * (1 - p.value * 0.5) - h * 0.17 * p.value },
      { rotate: `${(1 - p.value) * 12}deg` },
    ],
  }));
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.peekClip,
        { left: offset + index * step + step / 2 - PEEK / 2, height: h * 0.56, top: -h * 0.56 + 1 },
      ]}
    >
      <Animated.View style={[{ width: PEEK, height: h, top: -h * 0.44 }, style]}>
        <Image source={petImage(species, mood)} contentFit="contain" style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

/** Hauteur à réserver en bas d'un écran sous la barre flottante (hors zone de sécurité). */
export const TAB_BAR_SPACE = BAR_HEIGHT + space.lg + space.sm;

/**
 * Hauteur exacte occupée par la barre flottante depuis le bas de l'écran (indicateur d'accueil compris), plus un
 * écart : le dernier élément d'un onglet s'arrête au-dessus de la barre, jamais dessous.
 */
export function useTabBarSpace(): number {
  return useTabBarTop() + space.sm;
}

/** Haut de la barre flottante, depuis le bas de l'écran (indicateur d'accueil compris). */
export function useTabBarTop(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, space.lg) + BAR_HEIGHT;
}

/**
 * Barre d'onglets : pilule blanche flottante (carte du mode en sombre), onglet actif en pilule de surface. Utilisable comme `tabBar` d'expo-router :
 * `tabBar={(p) => <BottomTabBar items={…} activeKey={p.state.routes[p.state.index].name} onPress={(k) => p.navigation.navigate(k)} />}`.
 */
export function BottomTabBar<K extends string>({
  items,
  activeKey,
  onPress,
  onLongPress,
  floating = true,
  peek,
  accessibilityLabel,
  style,
}: BottomTabBarProps<K>) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const bottom = Math.max(insets.bottom, space.lg);
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    items.findIndex((it) => it.key === activeKey),
  );
  const seg = items.length ? (width - 2 - PAD * 2 - GAP * (items.length - 1)) / items.length : 0;
  const indicator = useIndicator(index);
  const pill = useIndicatorStyle(indicator, seg + GAP, 0.1);
  // Onglet où la tête sort, figé au moment du tirage (un changement d'onglet pendant qu'elle est sortie ne la déplace pas).
  const [peekAt, setPeekAt] = useState<{ key: number; index: number }>({ key: 0, index: 0 });
  const last = useRef(activeKey);
  useEffect(() => {
    // Rare : le budget décide (hasard déterministe, pause de 3 min, rien au lancement) ; jamais sous une feuille.
    if (
      last.current !== activeKey &&
      peek &&
      !reduced &&
      !isOverlayOpen() &&
      claimTabPeek(peek.seed ?? peek.species)
    )
      setPeekAt((p) => ({ key: p.key + 1, index }));
    last.current = activeKey;
  }, [activeKey, peek, reduced, index]);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View
      pointerEvents="box-none"
      style={[floating ? styles.floating : null, { paddingBottom: bottom }, styles.outer, style]}
    >
      {peek && peekAt.key > 0 && width > 0 ? (
        <TabPeek
          species={peek.species}
          mood={peek.mood}
          index={peekAt.index}
          step={seg + GAP}
          offset={SIDE + 1 + PAD}
          show={peekAt.key}
        />
      ) : null}
      <View
        accessibilityRole="tablist"
        accessibilityLabel={accessibilityLabel}
        onLayout={onLayout}
        style={styles.bar}
      >
        {width > 0 ? (
          <Animated.View pointerEvents="none" style={[styles.pill, { width: seg }, pill]} />
        ) : null}
        {items.map((it, i) => (
          <TabBarItem
            key={it.key}
            label={it.label}
            glyph={it.glyph}
            badge={it.badge}
            accessibilityLabel={it.accessibilityLabel}
            active={it.key === activeKey}
            indicator={width > 0 ? indicator : undefined}
            index={i}
            onPress={() => onPress(it.key)}
            onLongPress={onLongPress ? () => onLongPress(it.key) : undefined}
          />
        ))}
      </View>
    </View>
  );
}

const styles = themed(() => ({
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // À 14 des bords (environ 65 pt par onglet à 320 pt, 83 à 390).
  outer: { paddingHorizontal: SIDE },
  // Onglet actif : pilule de surface (pilule complète, décision du fondateur), libellé à l'encre.
  pill: {
    position: 'absolute',
    top: PAD,
    left: PAD,
    height: ITEM_HEIGHT,
    borderRadius: radius.tabBar,
    backgroundColor: theme.barreActif,
  },
  peekClip: { position: 'absolute', width: PEEK, overflow: 'hidden' },
  // Pilule blanche flottante à ombre douce (§9.13) ; en sombre, carte `#1C1C22` cerclée d'un filet.
  bar: {
    flexDirection: 'row',
    gap: GAP,
    padding: PAD,
    height: BAR_HEIGHT,
    borderRadius: radius.tabBar,
    borderWidth: 1,
    borderColor: theme.scheme === 'dark' ? veil.line : 'transparent',
    backgroundColor: theme.barre,
    ...shadow.soft,
  },
}));
