import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { haptic } from '../lib/haptics';
import { useReducedMotion } from '../lib/motion';
import { BackDisc, CtaButton, Segments, speciesRing } from '../molecules/NightKit';
import { Canvas } from './Canvas';

/** Les trois touchers : il tremble, il se fêle, il éclate (ms de chaque effet). */
export const EGG_SHAKE_MS = 620;
export const EGG_CRACK_MS = 520;
export const EGG_BURST_MS = 760;
export const EGG_TAPS = 3;

export interface EggTemplateProps {
  onBack?: () => void;
  backLabel: string;
  segments: { done: number; total: number; label?: string };
  title: string;
  text: string;
  species: Species;
  /** « Sa couleur » : les quatre espèces, leur couleur et leur nom lu. */
  colorTitle: string;
  colors: readonly { species: Species; label: string }[];
  onSpecies: (s: Species) => void;
  note: string;
  /** VoiceOver : « Réveiller ton minimoa » ; l'état annoncé après chaque toucher (« Il tremble. »…). */
  eggLabel: string;
  stateLabels: readonly [string, string, string, string];
  dotsLabel: string;
  /** « Réduire les animations » : un bouton fait naître en un toucher. */
  wakeLabel: string;
  /** Éclos : passe à la naissance (après l'éclat). */
  onHatched: () => void;
  /** Film image par image : instant figé et touchers datés (ms) ; sinon l'horloge tourne et les touchers sont réels. */
  scripted?: { at: number; taps: readonly number[] };
}

const SHARDS = Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * Math.PI * 2 + (i % 2 ? 0.3 : -0.2), d: 120 + ((i * 37) % 70), s: 10 + ((i * 7) % 12), r: (i * 53) % 360 }));

function Shard({ clock, start, shard, color }: { clock: SharedValue<number>; start: SharedValue<number>; shard: (typeof SHARDS)[number]; color: string }) {
  const style = useAnimatedStyle(() => {
    const p = start.value < 0 ? 0 : Math.min(1, Math.max(0, (clock.value - start.value) / EGG_BURST_MS));
    const x = Math.cos(shard.a) * shard.d * p;
    const y = Math.sin(shard.a) * shard.d * p + 260 * p * p;
    return { opacity: p > 0 && p < 1 ? 1 - p * 0.8 : 0, transform: [{ translateX: x }, { translateY: y }, { rotate: `${shard.r + p * 420}deg` }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -shard.s / 2, top: -shard.s / 2, width: shard.s, height: shard.s * 0.8, borderRadius: 3, backgroundColor: color }, style]} />;
}

/**
 * Un œuf t'attend (W-A2) : l'œuf de verre sur son halo, trois touchers pour le réveiller (il tremble, il se fêle, il
 * éclate : rotation amortie, image fêlée et éclat, morceaux qui volent et flash du halo, chacun avec son retour
 * haptique), la couleur choisit l'espèce et change l'œuf et le halo en direct. Une seule horloge ; « Réduire les
 * animations » : un bouton « Le réveiller » fait naître en un toucher, sans secousses.
 */
export function EggTemplate(props: EggTemplateProps) {
  const { onBack, backLabel, segments, title, text, species, colorTitle, colors, onSpecies, note, eggLabel, stateLabels, dotsLabel, wakeLabel, onHatched, scripted } = props;
  const reduced = useReducedMotion();
  const clock = useSharedValue(scripted?.at ?? 0);
  const mount = useRef(Date.now());
  const [taps, setTaps] = useState<number[]>([]);
  const all = scripted ? scripted.taps : taps;
  const stage = scripted ? all.filter((x) => scripted.at >= x).length : taps.length;
  const tapAt = (i: number): number => all[i] ?? -1;
  const shake = useSharedValue(-1);
  const crack = useSharedValue(-1);
  const burst = useSharedValue(-1);

  useEffect(() => {
    if (scripted) {
      clock.value = scripted.at;
      return;
    }
    clock.value = withTiming(10 * 60_000, { duration: 10 * 60_000, easing: Easing.linear });
  }, [scripted, clock]);
  useEffect(() => {
    shake.value = tapAt(0);
    crack.value = tapAt(1);
    burst.value = tapAt(2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all.join(','), shake, crack, burst]);

  const tap = () => {
    if (scripted || taps.length >= EGG_TAPS) return;
    const now = Date.now() - mount.current;
    const next = reduced ? [now, now, now] : [...taps, now];
    setTaps(next);
    haptic(next.length === 1 ? 'light' : next.length === 2 ? 'medium' : 'heavy');
    if (next.length >= EGG_TAPS) setTimeout(onHatched, reduced ? 250 : EGG_BURST_MS);
  };

  const eggStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const last = Math.max(shake.value, crack.value);
    const d = last < 0 ? -1 : t - last;
    const rot = d >= 0 && d < EGG_SHAKE_MS && !reduced ? 11 * Math.sin((2 * Math.PI * d) / 150) * Math.exp(-d / 210) : 0;
    const b = burst.value >= 0 ? Math.min(1, Math.max(0, (t - burst.value) / 180)) : 0;
    return { opacity: 1 - b, transform: [{ rotate: `${rot}deg` }, { scale: 1 + 0.12 * b }] };
  });
  const flashStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const f = (start: number, len: number, peak: number) => (start >= 0 && t >= start && t < start + len ? peak * Math.sin((Math.PI * (t - start)) / len) : 0);
    return { opacity: 1 + f(crack.value, EGG_CRACK_MS, 0.6) + f(burst.value, EGG_BURST_MS, 1.6), transform: [{ scale: 1 + f(burst.value, EGG_BURST_MS, 0.25) }] };
  });
  const sparkStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const d = crack.value < 0 ? -1 : t - crack.value;
    const on = d >= 0 && d < EGG_CRACK_MS;
    return { opacity: on ? 1 - d / EGG_CRACK_MS : 0, transform: [{ scale: on ? 0.4 + (1.2 * d) / EGG_CRACK_MS : 0 }] };
  });
  const pose = stage >= 2 ? 'oeuf_fele' : 'oeuf';
  const ring = speciesRing[species];
  const dots = useMemo(() => Array.from({ length: EGG_TAPS }, (_, i) => i <= Math.min(stage, EGG_TAPS - 1)), [stage]);

  return (
    <Canvas>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, flashStyle]}>
        <Glow color={ring} size={520} top={110} opacity={0.32} />
      </Animated.View>
      {onBack ? <BackDisc onPress={onBack} accessibilityLabel={backLabel} /> : null}
      <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} />
      <At top={124} left={24} right={24} gap={8}>
        <Typo size={36} weight="display" upper center leading={0.98} accessibilityRole="header">
          {title}
        </Typo>
        <Typo size={16} color={kit.texte2} center>
          {text}
        </Typo>
      </At>
      <At top={236} center>
        <Pressable
          onPress={reduced ? undefined : tap}
          disabled={reduced}
          scaleTo={0.97}
          accessibilityRole="button"
          accessibilityLabel={eggLabel}
          accessibilityValue={{ text: stateLabels[Math.min(stage, 3)] }}
          accessibilityLiveRegion="polite"
          haptic={false}
        >
          <Animated.View style={eggStyle}>
            <Figure species={species} pose={pose} w={250} h={294} />
          </Animated.View>
          <View pointerEvents="none" style={{ position: 'absolute', left: 125, top: 120 }}>
            <Animated.View style={[{ position: 'absolute', left: -60, top: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: kit.blanc }, sparkStyle]} />
            {reduced
              ? null
              : SHARDS.map((s, i) => <Shard key={i} clock={clock} start={burst} shard={s} color={i % 3 === 0 ? kit.blanc : ring} />)}
          </View>
        </Pressable>
      </At>
      <At top={556} left={0} right={0} center>
        <View accessible accessibilityLabel={dotsLabel} style={{ flexDirection: 'row', gap: 10 }}>
          {dots.map((on, i) => (
            <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: on ? kit.jaune : kit.surface }} />
          ))}
        </View>
      </At>
      <At top={600} left={24} right={24} gap={14} center>
        <Typo size={13} weight={600} color={kit.texte2} upper tracking={0.08}>
          {colorTitle}
        </Typo>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 20 }}>
          {colors.map((c) => {
            const on = c.species === species;
            return (
              <Pressable
                key={c.species}
                onPress={() => onSpecies(c.species)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on, selected: on }}
                accessibilityLabel={c.label}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: speciesRing[c.species], borderWidth: 3, borderColor: on ? kit.blanc : 'transparent' }}
              />
            );
          })}
        </View>
      </At>
      {reduced ? (
        <At bottom={34} left={16} right={16}>
          <CtaButton label={wakeLabel} onPress={tap} />
        </At>
      ) : (
        <At bottom={40} left={24} right={24}>
          <Typo size={13} color={kit.texte2} center>
            {note}
          </Typo>
        </At>
      )}
    </Canvas>
  );
}
