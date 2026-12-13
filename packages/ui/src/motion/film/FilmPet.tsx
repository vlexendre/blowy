import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { RENDER_RATIO, type Src } from '../../assets/pets';
import { Halo } from '../../atoms/Halo';
import { useFilm } from './context';
import { placeAt } from './place';
import { clamp01, type FilmTrack, within, wobble } from './timeline';

/** Une pose du minimoa, prise à l'instant `t` (ms) ; `flip` : retournée (regarde à droite). */
export interface FilmPose {
  t: number;
  source: Src;
  flip?: boolean;
}

export interface FilmPetProps {
  /** Poses dans l'ordre du temps : la première est montrée dès le début. */
  poses: readonly FilmPose[];
  /** Largeur à l'échelle 1, en fraction de la largeur de l'écran (toile 900 × 1000). */
  size: number;
  /** `x` : centre ; `y` : ligne du sol (les pieds), en fraction de l'écran ; échelle, opacité, rotation. */
  track: FilmTrack;
  /** Respiration lente (écrasement doux) entre `from` et `to`. */
  breathe?: { from: number; to: number };
  /** Balancement (il salue) entre `from` et `to`. */
  sway?: { from: number; to: number };
  /** Atterrissages (ms) : il s'écrase puis rebondit, comme à chaque changement de pose. */
  landings?: readonly number[];
  /** Fondu enchaîné entre deux poses (ms). */
  crossfade?: number;
  /** Halo de sa couleur derrière lui (`size` : diamètre en largeurs du minimoa), qui s'éteint avant `to` (ms). */
  halo?: { color: string; size: number; strength?: number; to?: number };
}

/** Ligne du sol de la toile des poses (y = 958 sur 1000) : l'écrasement se fait autour des pieds. */
const GROUND = 0.958;

function PoseLayer({ clock, poses, index, crossfade }: { clock: SharedValue<number>; poses: readonly FilmPose[]; index: number; crossfade: number }) {
  const pose = poses[index]!;
  const next = poses[index + 1];
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    const shown = index === 0 ? 1 : clamp01((t - pose.t) / crossfade);
    // La pose suivante arrive par-dessus : celle-ci ne s'efface qu'une fois l'autre pleinement là.
    return { opacity: next && t >= next.t + crossfade ? 0 : shown };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={pose.source} contentFit="contain" transition={0} style={[StyleSheet.absoluteFill, pose.flip ? styles.flip : null]} />
    </Animated.View>
  );
}

/**
 * Minimoa du film : une suite de poses en verre enchaînées en fondu rapide au creux d'un écrasement (il s'écrase,
 * s'étire, rebondit comme un ressort), placé et animé par l'horloge du film.
 */
function PetHalo({ clock, halo, w, h }: { clock: SharedValue<number>; halo: NonNullable<FilmPetProps['halo']>; w: number; h: number }) {
  const d = halo.size * w;
  const end = halo.to ?? Number.MAX_SAFE_INTEGER;
  const style = useAnimatedStyle(() => ({ opacity: 1 - clamp01((clock.value - (end - 300)) / 300) }));
  return (
    <Animated.View style={[styles.box, { width: d, height: d, left: (w - d) / 2, top: (h - d) / 2 }, style]}>
      <Halo color={halo.color} cx={0.5} cy={0.5} r={0.5} strength={halo.strength ?? 0.55} />
    </Animated.View>
  );
}

export function FilmPet({ poses, size, track, breathe, sway, landings = [], crossfade = 90, halo }: FilmPetProps) {
  const { clock, width, height } = useFilm();
  const w = size * width;
  const h = w / RENDER_RATIO;
  const shocks = [...poses.slice(1).map((p) => p.t), ...landings].sort((a, b) => a - b);
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    const p = placeAt(t, track, width, height);
    let last = -1;
    for (let i = 0; i < shocks.length; i++) if (shocks[i]! <= t) last = shocks[i]!;
    const squash = last < 0 ? 0 : 0.16 * wobble(t - last, 260, 130);
    const breath = breathe && within(t, breathe.from, breathe.to) ? 0.03 * Math.sin(((t - breathe.from) * 2 * Math.PI) / 2000) : 0;
    const swing = sway && within(t, sway.from, sway.to) ? 8 * Math.sin(((t - sway.from) * 2 * Math.PI) / 1000) : 0;
    const sy = p.s * (1 - squash + breath);
    const sx = p.s * (1 + squash * 0.7 - breath * 0.5);
    const below = h * (GROUND - 0.5);
    return {
      opacity: p.o,
      transform: [
        { translateX: p.x - w / 2 },
        { translateY: p.y - h * GROUND + below * (1 - sy) },
        { rotate: `${p.r + swing}deg` },
        { scaleX: sx },
        { scaleY: sy },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.box, { width: w, height: h }, style]}>
      {halo ? <PetHalo clock={clock} halo={halo} w={w} h={h} /> : null}
      {poses.map((_, i) => (
        <PoseLayer key={i} clock={clock} poses={poses} index={i} crossfade={crossfade} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0 },
  flip: { transform: [{ scaleX: -1 }] },
});
