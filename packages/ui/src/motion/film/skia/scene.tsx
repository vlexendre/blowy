/**
 * Matière du film (Skia) : aplats (coupe sèche ou jaillissement liquide), grain, points et halos, ondes, éclat, et
 * minimoas en verre (ombre portée de leur couleur, reflet qui glisse, traînées), tous calés sur l'horloge du film.
 */
import { Circle, Fill, Group, Image, LinearGradient, RadialGradient, Rect, Shader, Shadow, type SkImage, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { RENDER_RATIO } from '../../../assets/pets';
import { useFilm } from '../context';
import { placeAt } from '../place';
import { beat, clamp01, eased, type FilmTrack, within, wobble } from '../timeline';
import { filmShader, rgba } from './shaders';
import { useFilmAssets } from './stage';

export interface SkFloodProps {
  from: number;
  to: number;
  color: string;
  /** `cut` : coupe sèche ; `liquid` : l'aplat jaillit d'un point en goutte au bord ondulant (`duration` ms). */
  entry?: 'cut' | 'liquid';
  duration?: number;
  /** Point d'où jaillit l'aplat (fractions de l'écran). */
  origin?: { x: number; y: number };
}

export function SkFlood({ from, to, color, entry = 'cut', duration = 240, origin = { x: 0.5, y: 0.5 } }: SkFloodProps) {
  const { clock, width, height } = useFilm();
  const shown = useDerivedValue<number>(() => (within(clock.value, from, to) ? 1 : 0));
  const far = Math.hypot(width, height);
  const uniforms = useDerivedValue(() => {
    const p = eased('out', (clock.value - from) / duration, duration);
    return { center: vec(origin.x * width, origin.y * height), radius: p * far * 1.05, wobble: 26 * (1 - p) + 4, phase: clock.value / 90, color: rgba(color) };
  });
  if (entry === 'cut') return <Rect x={0} y={0} width={width} height={height} color={color} opacity={shown} />;
  return (
    <Group opacity={shown}>
      <Fill>
        <Shader source={filmShader('liquid')} uniforms={uniforms} />
      </Fill>
    </Group>
  );
}

/** Grain de pellicule léger entre `from` et `to` (une graine par image). */
export function SkGrain({ from, to, amount = 0.16 }: { from: number; to: number; amount?: number }) {
  const { clock, width, height } = useFilm();
  const shown = useDerivedValue<number>(() => (within(clock.value, from, to) ? 1 : 0));
  const uniforms = useDerivedValue(() => ({ size: vec(width, height), seed: Math.floor(clock.value / 41) % 97, amount }));
  return (
    <Group opacity={shown}>
      <Fill>
        <Shader source={filmShader('grain')} uniforms={uniforms} />
      </Fill>
    </Group>
  );
}

export interface SkGlowProps {
  /** `dot` : point plein ; `halo` : lueur radiale ; `ring` : anneau. */
  kind: 'dot' | 'halo' | 'ring';
  color: string;
  /** Point : diamètre en pt ; halo et anneau : diamètre en fraction de la largeur. */
  size: number;
  track: FilmTrack;
  pulse?: { from: number; to: number; every: number; amount: number };
  strength?: number;
}

export function SkGlow({ kind, color, size, track, pulse, strength = 0.6 }: SkGlowProps) {
  const { clock, width, height } = useFilm();
  const r = kind === 'dot' ? size / 2 : (size * width) / 2;
  const state = useDerivedValue(() => {
    const t = clock.value;
    const p = placeAt(t, track, width, height);
    const bump = pulse ? beat(t, pulse.from, pulse.to, pulse.every) * pulse.amount : 0;
    return { x: p.x, y: p.y, r: Math.max(0.01, r * p.s * (1 + bump)), o: p.o };
  });
  const cx = useDerivedValue(() => state.value.x);
  const cy = useDerivedValue(() => state.value.y);
  const radius = useDerivedValue(() => state.value.r);
  const opacity = useDerivedValue(() => state.value.o);
  const c = useDerivedValue(() => vec(state.value.x, state.value.y));
  if (kind === 'dot') return <Circle cx={cx} cy={cy} r={radius} color={color} opacity={opacity} />;
  if (kind === 'ring') return <Circle cx={cx} cy={cy} r={radius} color={color} opacity={opacity} style="stroke" strokeWidth={3} />;
  const alpha = (a: number) => rgbaString(color, a);
  return (
    <Group opacity={opacity}>
      <Circle cx={cx} cy={cy} r={radius}>
        <RadialGradient c={c} r={radius} colors={[alpha(strength), alpha(strength * 0.5), alpha(0)]} positions={[0, 0.45, 1]} />
      </Circle>
    </Group>
  );
}

function rgbaString(hex: string, a: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Ondes : anneaux qui partent d'un point et s'élargissent en s'effaçant (un par instant de `at`). */
export function SkRipples({ at, color, x = 0.5, y = 0.5, reach = 0.6, duration = 900 }: { at: readonly number[]; color: string; x?: number; y?: number; reach?: number; duration?: number }) {
  return (
    <Group>
      {at.map((t0) => (
        <Ripple key={t0} t0={t0} color={color} x={x} y={y} reach={reach} duration={duration} />
      ))}
    </Group>
  );
}

function Ripple({ t0, color, x, y, reach, duration }: { t0: number; color: string; x: number; y: number; reach: number; duration: number }) {
  const { clock, width, height } = useFilm();
  const r = useDerivedValue(() => Math.max(0.01, eased('out', (clock.value - t0) / duration, duration) * reach * width));
  const opacity = useDerivedValue(() => (clock.value < t0 ? 0 : 0.7 * (1 - clamp01((clock.value - t0) / duration))));
  const stroke = useDerivedValue(() => 6 * (1 - clamp01((clock.value - t0) / duration)) + 1);
  return <Circle cx={x * width} cy={y * height} r={r} color={color} opacity={opacity} style="stroke" strokeWidth={stroke} />;
}

/** Éclat d'une rencontre : flash blanc qui s'ouvre et anneau de choc de couleur. */
export function SkShock({ at, color, x = 0.5, y = 0.5 }: { at: number; color: string; x?: number; y?: number }) {
  const { clock, width, height } = useFilm();
  const cx = x * width;
  const cy = y * height;
  const flashR = useDerivedValue(() => Math.max(0.01, eased('out', (clock.value - at) / 420, 420) * width * 0.9));
  const flashO = useDerivedValue(() => (clock.value < at ? 0 : 0.95 * (1 - clamp01((clock.value - at) / 420))));
  const ringR = useDerivedValue(() => Math.max(0.01, eased('out', (clock.value - at) / 700, 700) * Math.hypot(width, height) * 0.7));
  const ringO = useDerivedValue(() => (clock.value < at ? 0 : 1 - clamp01((clock.value - at) / 700)));
  const ringW = useDerivedValue(() => 18 * (1 - clamp01((clock.value - at) / 700)) + 1);
  const c = vec(cx, cy);
  return (
    <Group>
      <Group opacity={flashO}>
        <Circle cx={cx} cy={cy} r={flashR}>
          <RadialGradient c={c} r={flashR} colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']} positions={[0, 0.35, 1]} />
        </Circle>
      </Group>
      <Circle cx={cx} cy={cy} r={ringR} color={color} opacity={ringO} style="stroke" strokeWidth={ringW} />
    </Group>
  );
}

/** Une pose du minimoa : image (clé de `FilmImages`) prise à l'instant `t` ; `flip` : retournée. */
export interface SkPose {
  t: number;
  image: string;
  flip?: boolean;
}

export interface SkPetProps {
  poses: readonly SkPose[];
  /** Largeur à l'échelle 1, fraction de la largeur de l'écran ; `track.y` : ligne du sol (les pieds). */
  size: number;
  track: FilmTrack;
  breathe?: { from: number; to: number };
  sway?: { from: number; to: number };
  landings?: readonly number[];
  /** Ombre portée de sa couleur, sous lui. */
  shadow?: string;
  /** Reflet qui glisse sur le verre, à ces instants. */
  glints?: readonly number[];
  /** Traînées (trois échos) quand il file vite. */
  trail?: boolean;
  /** Halo de sa couleur derrière lui (diamètre en largeurs du minimoa), éteint avant `to`. */
  halo?: { color: string; size: number; to?: number };
}

/** Ligne du sol de la toile des poses (y = 958 sur 1000). */
const GROUND = 0.958;

/** Transformation du minimoa à l'instant `t` (pieds au sol, écrasement autour des pieds). */
function petTransform(t: number, p: SkPetProps, shocks: readonly number[], w: number, h: number, width: number, height: number) {
  'worklet';
  const at = placeAt(t, p.track, width, height);
  let last = -1;
  for (let i = 0; i < shocks.length; i++) if (shocks[i]! <= t) last = shocks[i]!;
  const squash = last < 0 ? 0 : 0.16 * wobble(t - last, 260, 130);
  const breath = p.breathe && within(t, p.breathe.from, p.breathe.to) ? 0.03 * Math.sin(((t - p.breathe.from) * 2 * Math.PI) / 2000) : 0;
  const swing = p.sway && within(t, p.sway.from, p.sway.to) ? (8 * Math.PI) / 180 * Math.sin(((t - p.sway.from) * 2 * Math.PI) / 1000) : 0;
  const sy = at.s * (1 - squash + breath);
  const sx = at.s * (1 + squash * 0.7 - breath * 0.5);
  return {
    o: at.o,
    m: [
      { translateX: at.x },
      { translateY: at.y },
      { rotate: (at.r * Math.PI) / 180 + swing },
      { scaleX: sx },
      { scaleY: sy },
      { translateX: -w / 2 },
      { translateY: -h * GROUND },
    ],
  };
}

export function SkPet(props: SkPetProps) {
  const { poses, size, breathe, landings = [], shadow, glints = [], trail, halo } = props;
  const { clock, width, height } = useFilm();
  const { images } = useFilmAssets();
  const w = size * width;
  const h = w / RENDER_RATIO;
  const shocks = useMemo(() => [...poses.slice(1).map((p) => p.t), ...landings].sort((a, b) => a - b), [poses, landings]);
  const now = useDerivedValue(() => petTransform(clock.value, props, shocks, w, h, width, height));
  const transform = useDerivedValue(() => now.value.m);
  const opacity = useDerivedValue(() => now.value.o);
  void breathe;
  return (
    <Group>
      {trail ? [3, 2, 1].map((k) => <Trail key={k} k={k} props={props} shocks={shocks} w={w} h={h} />) : null}
      <Group transform={transform} opacity={opacity}>
        {halo ? <PetHalo halo={halo} w={w} h={h} /> : null}
        {poses.map((pose, i) => (
          <PoseImage key={i} image={images[pose.image] ?? null} flip={pose.flip} index={i} poses={poses} w={w} h={h} shadow={shadow} clock={clock} />
        ))}
        {glints.length ? <Glint glints={glints} poses={poses} images={images} w={w} h={h} clock={clock} /> : null}
      </Group>
    </Group>
  );
}

function poseOpacity(t: number, poses: readonly SkPose[], index: number): number {
  'worklet';
  const pose = poses[index]!;
  const next = poses[index + 1];
  const shown = index === 0 ? 1 : clamp01((t - pose.t) / 90);
  return next && t >= next.t + 90 ? 0 : shown;
}

function PoseImage({ image, flip, index, poses, w, h, shadow, clock }: { image: SkImage | null; flip?: boolean; index: number; poses: readonly SkPose[]; w: number; h: number; shadow?: string; clock: SharedValue<number> }) {
  const opacity = useDerivedValue(() => poseOpacity(clock.value, poses, index));
  const mirror = flip ? [{ translateX: w }, { scaleX: -1 }] : [];
  return (
    <Group opacity={opacity} transform={mirror}>
      <Image image={image} x={0} y={0} width={w} height={h} fit="contain">
        {shadow ? <Shadow dx={0} dy={w * 0.05} blur={w * 0.07} color={rgbaString(shadow, 0.85)} /> : null}
      </Image>
    </Group>
  );
}

/** Reflet : une bande de lumière qui traverse le verre en diagonale (limitée au dessin du minimoa). */
function Glint({ glints, poses, images, w, h, clock }: { glints: readonly number[]; poses: readonly SkPose[]; images: Readonly<Record<string, SkImage>>; w: number; h: number; clock: SharedValue<number> }) {
  const band = useDerivedValue(() => {
    const t = clock.value;
    let p = -1;
    for (const g of glints) if (t >= g && t < g + 650) p = (t - g) / 650;
    return p < 0 ? -10 : p;
  });
  const transform = useDerivedValue(() => [{ translateX: -w + band.value * w * 2.4 }]);
  const visible = useDerivedValue<number>(() => (band.value < 0 ? 0 : 1));
  return (
    <Group layer opacity={visible}>
      {poses.map((pose, i) => (
        <MaskPose key={i} image={images[pose.image] ?? null} flip={pose.flip} index={i} poses={poses} w={w} h={h} clock={clock} />
      ))}
      <Group transform={transform} blendMode="srcIn">
        <Rect x={0} y={0} width={w} height={h}>
          <LinearGradient start={vec(0, h)} end={vec(w, 0)} colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)']} positions={[0, 0.38, 0.5, 0.62, 1]} />
        </Rect>
      </Group>
    </Group>
  );
}

function MaskPose({ image, flip, index, poses, w, h, clock }: { image: SkImage | null; flip?: boolean; index: number; poses: readonly SkPose[]; w: number; h: number; clock: SharedValue<number> }) {
  const opacity = useDerivedValue(() => poseOpacity(clock.value, poses, index));
  const mirror = flip ? [{ translateX: w }, { scaleX: -1 }] : [];
  return (
    <Group opacity={opacity} transform={mirror}>
      <Image image={image} x={0} y={0} width={w} height={h} fit="contain" />
    </Group>
  );
}

function Trail({ k, props, shocks, w, h }: { k: number; props: SkPetProps; shocks: readonly number[]; w: number; h: number }) {
  const { clock, width, height } = useFilm();
  const { images } = useFilmAssets();
  const lag = k * 45;
  const state = useDerivedValue(() => {
    const t = clock.value;
    const a = placeAt(t, props.track, width, height);
    const b = placeAt(t - lag, props.track, width, height);
    const speed = Math.hypot(a.x - b.x, a.y - b.y) / lag;
    const m = petTransform(t - lag, props, shocks, w, h, width, height);
    return { m: m.m, o: m.o * Math.min(1, speed * 1.6) * (0.36 - k * 0.09) };
  });
  const transform = useDerivedValue(() => state.value.m);
  const opacity = useDerivedValue(() => state.value.o);
  const pose = props.poses[0]!;
  return (
    <Group transform={transform} opacity={opacity}>
      <Image image={images[pose.image] ?? null} x={0} y={0} width={w} height={h} fit="contain" />
    </Group>
  );
}

function PetHalo({ halo, w, h }: { halo: NonNullable<SkPetProps['halo']>; w: number; h: number }) {
  const { clock } = useFilm();
  const end = halo.to ?? Number.MAX_SAFE_INTEGER;
  const opacity = useDerivedValue(() => 1 - clamp01((clock.value - (end - 300)) / 300));
  const r = (halo.size * w) / 2;
  const c = vec(w / 2, h / 2);
  return (
    <Group opacity={opacity}>
      <Circle cx={w / 2} cy={h / 2} r={r}>
        <RadialGradient c={c} r={r} colors={[rgbaString(halo.color, 0.55), rgbaString(halo.color, 0.27), rgbaString(halo.color, 0)]} positions={[0, 0.45, 1]} />
      </Circle>
    </Group>
  );
}
