import type { Mood, Species } from '@blowy/domain';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTabBarFade } from '../lib/tab-bar-fade';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type PetPose, petImage, RENDER_RATIO } from '../assets/pets';
import type { GlyphName } from '../atoms/Glyph';
import type { VerreName } from '../assets/verre';
import { useIncreasedContrast, useReduceTransparency } from '../lib/a11y';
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
  /** Objet de verre de l'onglet (maison, main, bulle, cœur) ; sans lui, le picto au trait `glyph`. */
  objet?: VerreName;
  badge?: number;
  /** Ce que VoiceOver lit, pastille comprise (« Chats, 3 non lus ») ; par défaut, le libellé. */
  accessibilityLabel?: string;
}

export interface BottomTabBarProps<K extends string = string> {
  /** Les 4 onglets, chacun avec son libellé visible : Minimoa · Rencontres · Chats · Moi. */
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
  /**
   * Barre rangée (W-Soin : on s'occupe du minimoa) : elle glisse sous le bord de l'écran et ne capte plus rien, mais
   * reste montée. Le verre natif (`GlassView`) ne doit jamais être retiré de la hiérarchie pendant que la lentille
   * bouge : le démonter à chaque soin faisait planter l'app sur iPhone.
   */
  hidden?: boolean;
}

/** Pilule de 64 pt : onglets de 50 (pictogramme + libellé) + 2 × 6 de marge intérieure + 2 × 1 de filet. */
const PAD = 6;
const GAP = 2;
const BAR_HEIGHT = ITEM_HEIGHT + 2 * PAD + 2;
const PEEK = 52;
/** Marge latérale de la barre (charte : 16). */
const SIDE = 16;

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

/** Hauteur du fondu de bord au-dessus de la barre : le contenu qui passe dessous s'efface doucement. */
const FADE = 28;

/** Verre système (iOS 26, Liquid Glass) : lu une fois, il ne change pas pendant la vie de l'app. */
const LIQUID_GLASS = Platform.OS === 'ios' && (() => {
  try {
    return isLiquidGlassAvailable();
  } catch {
    return false;
  }
})();

/**
 * Matériau de la barre : verre système (iOS 26), sinon flou du système teinté selon le thème + remplissage translucide
 * (iOS plus ancien, web) ; opaque sur Android et avec « Réduire la transparence ».
 */
type Material = 'glass' | 'blur' | 'opaque';
function useBarMaterial(): Material {
  const reduceTransparency = useReduceTransparency();
  if (Platform.OS === 'android' || reduceTransparency) return 'opaque';
  return LIQUID_GLASS ? 'glass' : 'blur';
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
  return Math.max(insets.bottom - 12, 22) + BAR_HEIGHT;
}

/**
 * Barre d'onglets en verre : pilule flottante en Liquid Glass sur iOS 26 (`expo-glass-effect`), sinon flou du système
 * et remplissage translucide (`expo-blur`), opaque sur Android et avec « Réduire la transparence » ; onglet actif en
 * lentille de verre ; le contenu passe dessous avec un fondu de bord. Utilisable comme `tabBar` d'expo-router :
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
  hidden = false,
}: BottomTabBarProps<K>) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  // W-Accueil : la pilule à 22 pt du bas sur un iPhone à barre d'accueil (marge 34), jamais plus près du bord.
  const bottom = Math.max(insets.bottom - 12, 22);
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    items.findIndex((it) => it.key === activeKey),
  );
  const seg = items.length ? (width - 2 - PAD * 2 - GAP * (items.length - 1)) / items.length : 0;
  const indicator = useIndicator(index);
  // « Réduire les animations » : la lentille saute d'un onglet à l'autre, sans s'étirer (pas de morphing).
  const pill = useIndicatorStyle(indicator, seg + GAP, reduced ? 0 : 0.1);
  const material = useBarMaterial();
  const contrast = useIncreasedContrast();
  const scheme = theme.scheme;
  const fade = useTabBarFade();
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
  // Rangée : elle descend sous le bord (et s'efface) ; de retour : elle remonte.
  const away = useSharedValue(hidden ? 1 : 0);
  useEffect(() => {
    away.value = reduced ? withTiming(hidden ? 1 : 0, { duration: 160 }) : withSpring(hidden ? 1 : 0, { damping: 22, stiffness: 240 });
  }, [hidden, reduced, away]);
  const slide = useAnimatedStyle(() => ({ opacity: 1 - away.value, transform: [{ translateY: away.value * (BAR_HEIGHT + 60) }] }));
  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[floating ? styles.floating : null, { paddingBottom: bottom }, styles.outer, style, slide]}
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
      {floating && fade ? (
        // Fondu de bord : le contenu (carte, scène, listes) passe sous la barre et s'efface doucement.
        <LinearGradient pointerEvents="none" colors={theme.fonduBas} style={[styles.fade, { height: FADE + BAR_HEIGHT + bottom }]} />
      ) : null}
      <View style={styles.shadow}>
        <View
          accessibilityRole="tablist"
          accessibilityLabel={accessibilityLabel}
          onLayout={onLayout}
          style={[styles.bar, material === 'opaque' ? styles.opaque : null, { borderColor: contrast ? theme.verre.filetFort : theme.verre.filet }]}
        >
          {material === 'glass' ? (
            <GlassView pointerEvents="none" glassEffectStyle="regular" colorScheme={scheme} tintColor={theme.verre.teinte} style={StyleSheet.absoluteFill} />
          ) : material === 'blur' ? (
            <>
              <BlurView pointerEvents="none" intensity={60} tint={scheme === 'dark' ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} style={StyleSheet.absoluteFill} />
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.blurFill]} />
            </>
          ) : null}
          {width > 0 ? (
            <Animated.View pointerEvents="none" style={[styles.pill, material === 'opaque' ? styles.pillOpaque : styles.lens, contrast && material !== 'opaque' ? styles.lensStrong : null, { width: seg }, pill]}>
              {/* Onglet actif : une lentille de verre (pas d'aplat), comme l'onglet choisi d'iOS 26. */}
              {material === 'glass' ? <GlassView pointerEvents="none" glassEffectStyle="clear" colorScheme={scheme} style={[StyleSheet.absoluteFill, styles.lensGlass]} /> : null}
            </Animated.View>
          ) : null}
          {items.map((it, i) => (
            <TabBarItem
              key={it.key}
              label={it.label}
              glyph={it.glyph}
              objet={it.objet}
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
    </Animated.View>
  );
}

const styles = themed(() => ({
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // À 16 des bords (environ 64 pt par onglet à 320 pt, 82 à 390).
  outer: { paddingHorizontal: SIDE },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // Onglet actif : pilule complète (décision du fondateur). En verre : une lentille claire cerclée d'un reflet.
  pill: {
    position: 'absolute',
    top: PAD,
    left: PAD,
    height: ITEM_HEIGHT,
    borderRadius: radius.tabBar,
    overflow: 'hidden',
  },
  pillOpaque: { backgroundColor: theme.barreActif },
  lens: { backgroundColor: theme.verre.lentille, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.verre.lentilleBord },
  lensStrong: { borderWidth: 1, borderColor: theme.verre.filetFort },
  lensGlass: { borderRadius: radius.tabBar },
  peekClip: { position: 'absolute', width: PEEK, overflow: 'hidden' },
  // L'ombre douce de la pilule flottante (§9.13), portée par un parent : le verre, lui, est rogné à sa pilule.
  shadow: { borderRadius: radius.tabBar, ...shadow.soft },
  // Pilule de verre (rayon 999) : matériau dessous, filet d'un pixel (plus marqué avec « Augmenter le contraste »).
  bar: {
    flexDirection: 'row',
    gap: GAP,
    padding: PAD,
    height: BAR_HEIGHT,
    borderRadius: radius.tabBar,
    borderWidth: 1,
    overflow: 'hidden',
  },
  // Android, « Réduire la transparence » : la carte opaque du thème.
  opaque: { backgroundColor: theme.barre },
  blurFill: { backgroundColor: theme.verre.fond },
}));
