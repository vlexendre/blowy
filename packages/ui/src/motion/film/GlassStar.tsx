import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Verre } from '../../atoms/Verre';
import { span } from './stars';

export interface FlyingStarProps {
  /** Horloge de l'écran (ms). */
  clock: SharedValue<number>;
  /** Départ du vol et sa durée (ms). */
  start: number;
  duration: number;
  /** Centre de départ et d'arrivée, en points depuis le coin haut gauche du conteneur. */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** Déport latéral de l'arc (pt, signé) : des trajectoires décalées. */
  bend: number;
  /** Taille de l'étoile au plus haut de son vol (pt). Défaut 68. */
  size?: number;
  /** Taille au départ et à l'arrivée (fractions de `size`). */
  launch?: number;
  land?: number;
  /** Tours sur elle-même pendant le vol. */
  turns?: number;
}

/** Point de l'arc (courbe de Bézier quadratique) à l'avancement `p` : elle jaillit, monte, puis plonge sur la cible. */
function arc(p: number, a: { x: number; y: number }, b: { x: number; y: number }, bend: number): { x: number; y: number } {
  'worklet';
  const cx = (a.x + b.x) / 2 + bend;
  const cy = Math.min(a.y, b.y) - Math.abs(a.y - b.y) * 0.12;
  const q = 1 - p;
  return { x: q * q * a.x + 2 * q * p * cx + p * p * b.x, y: q * q * a.y + 2 * q * p * cy + p * p * b.y };
}

/** Sort vite, ralentit au sommet, accélère vers la cible (aspirée). */
const flightEase = (p: number): number => {
  'worklet';
  return p < 0.5 ? 0.5 * (1 - Math.pow(1 - 2 * p, 2)) * 0.9 : 0.45 + 0.55 * Math.pow((p - 0.5) * 2, 1.6);
};

function Ghost({ clock, start, duration, from, to, bend, size, launch, land, turns, lag, alpha }: Required<FlyingStarProps> & { lag: number; alpha: number }) {
  const style = useAnimatedStyle(() => {
    const raw = span(clock.value, start, start + duration);
    const p = flightEase(Math.max(0, raw - lag));
    const flying = raw > lag && raw < 1;
    const { x, y } = arc(p, from, to, bend);
    // Grandit en sortant (jusqu'à `size` au sommet), rapetisse en frappant ; les échos, plus petits.
    const grow = p < 0.45 ? launch + (1 - launch) * Math.sin((Math.PI / 2) * (p / 0.45)) : 1 - (1 - land) * ((p - 0.45) / 0.55);
    const s = grow * (1 - lag * 1.6);
    return {
      opacity: flying ? alpha : 0,
      transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }, { rotate: `${p * 360 * turns + bend * 0.3}deg` }, { scale: s }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Verre name="etoile" size={size} />
    </Animated.View>
  );
}

/**
 * Une grande étoile de verre qui jaillit en arc, tourne et file vers sa cible, avec sa traînée (trois échos de plus en
 * plus pâles, en retard). Pilotée par l'horloge de l'écran : rien ne bouge hors de sa fenêtre.
 */
export function FlyingStar({ size = 68, launch = 0.4, land = 0.45, turns = 1.5, ...props }: FlyingStarProps) {
  const all = { ...props, size, launch, land, turns };
  return (
    <>
      <Ghost {...all} lag={0.18} alpha={0.12} />
      <Ghost {...all} lag={0.12} alpha={0.22} />
      <Ghost {...all} lag={0.06} alpha={0.42} />
      <Ghost {...all} lag={0} alpha={1} />
    </>
  );
}
