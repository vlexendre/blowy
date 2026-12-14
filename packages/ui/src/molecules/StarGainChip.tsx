import { kit } from '@blowy/tokens';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { useReducedMotion } from '../lib/motion';
import { ShockRing, Sparks } from '../motion/film/bursts';
import { FlyingStar } from '../motion/film/GlassStar';
import { kick, KICK_MS, span } from '../motion/film/stars';

export interface StarGainChipProps {
  /** « + 10 ». */
  label: string;
  accessibilityLabel: string;
  /** D'où part l'étoile, en pt depuis l'étoile de la pastille (le minimoa qu'on vient de soigner). */
  from: { x: number; y: number };
  /** Toucher à l'impact. */
  onImpact?: () => void;
}

/** Vol, impact, repos (ms) : moins d'une seconde. */
const FLIGHT = 520;
/** Onde et éclats de l'impact : finis avant l'arrêt de l'horloge (sinon ils resteraient figés). */
const RING = 380;
const END = FLIGHT + Math.max(KICK_MS, RING);
/** Centre de l'étoile dans la pastille (8 de marge, étoile de 30). */
const ICON = { x: 8 + 15, y: 22 };

/**
 * Le gain d'un soin (W-Soin, « + 10 ») : la même étoile de verre que le bilan, en version courte. Elle jaillit du
 * minimoa, file en arc vers la pastille et s'y pose : onde, éclats, la pastille claque. « Réduire les animations » :
 * la pastille, directement.
 */
export function StarGainChip({ label, accessibilityLabel, from, onImpact }: StarGainChipProps) {
  const reduced = useReducedMotion();
  const clock = useSharedValue(reduced ? END : 0);
  useEffect(() => {
    if (!reduced) clock.value = withTiming(END, { duration: END, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
  }, [clock, reduced]);
  useAnimatedReaction(
    () => clock.value >= FLIGHT,
    (hit, prev) => {
      if (onImpact && hit && prev === false) runOnJS(onImpact)();
    },
  );
  const chip = useAnimatedStyle(() => {
    const t = clock.value;
    const k = kick(t, FLIGHT);
    return { opacity: 0.35 + 0.65 * span(t, FLIGHT - 80, FLIGHT), transform: [{ scaleX: 1 + 0.28 * k }, { scaleY: 1 + 0.18 * k }] };
  });
  const icon = useAnimatedStyle(() => ({ opacity: clock.value >= FLIGHT ? 1 : 0 }));
  const text = useAnimatedStyle(() => {
    const t = clock.value;
    return { opacity: span(t, FLIGHT, FLIGHT + 80), transform: [{ scale: 1 + 0.35 * kick(t, FLIGHT) }] };
  });
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.wrap}>
      <Animated.View style={[styles.chip, chip]}>
        <Animated.View style={icon}>
          <Verre name="etoile" size={30} />
        </Animated.View>
        <Animated.View style={text}>
          <Typo size={15} weight={700}>
            {label}
          </Typo>
        </Animated.View>
      </Animated.View>
      <View pointerEvents="none" style={styles.anchor}>
        <ShockRing clock={clock} at={[FLIGHT]} x={0} y={0} color={kit.jaune} radius={56} duration={RING} />
        <Sparks clock={clock} at={[FLIGHT]} x={0} y={0} color={kit.jaune} count={8} reach={50} duration={RING} />
        <FlyingStar clock={clock} start={0} duration={FLIGHT} from={from} to={{ x: 0, y: 0 }} bend={-70} size={60} turns={1.2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexShrink: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingLeft: 8, paddingRight: 14, backgroundColor: kit.carte, borderWidth: 1, borderColor: kit.filetCarte, borderRadius: 22 },
  anchor: { position: 'absolute', left: ICON.x, top: ICON.y, width: 0, height: 0, overflow: 'visible' },
});
