import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Verre } from '../atoms/Verre';
import { within } from './starsTimeline';

export interface FlyingStarProps {
  /** Horloge de l'écran (ms). */
  clock: SharedValue<number>;
  /** Départ du vol et sa durée (ms). */
  start: number;
  duration: number;
  /** Centre de départ (bas de l'écran) et d'arrivée (la pastille), en points depuis le coin haut gauche. */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** Déport latéral de l'arc (pt, signé) : des trajectoires décalées. */
  bend: number;
  size?: number;
}

/** Point de l'arc (courbe de Bézier quadratique) à l'avancement `p`. */
function arc(p: number, a: { x: number; y: number }, b: { x: number; y: number }, bend: number): { x: number; y: number } {
  'worklet';
  const cx = (a.x + b.x) / 2 + bend;
  const cy = Math.min(a.y, b.y) + (a.y - b.y) * 0.15;
  const q = 1 - p;
  return { x: q * q * a.x + 2 * q * p * cx + p * p * b.x, y: q * q * a.y + 2 * q * p * cy + p * p * b.y };
}
/** Accélère vers la pastille (aspirée). */
const easeIn = (p: number): number => {
  'worklet';
  return p * p * (2.2 - 1.2 * p);
};

function Ghost({ clock, start, duration, from, to, bend, size, lag, alpha }: FlyingStarProps & { size: number; lag: number; alpha: number }) {
  const style = useAnimatedStyle(() => {
    const raw = within(clock.value, start, start + duration);
    const p = easeIn(Math.max(0, raw - lag));
    const flying = raw > lag && raw < 1;
    const { x, y } = arc(p, from, to, bend);
    const s = (0.55 + 0.6 * Math.sin(Math.PI * p)) * (1 - lag * 2);
    return {
      opacity: flying ? alpha : 0,
      transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }, { rotate: `${p * 540 + bend}deg` }, { scale: s }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Verre name="etoile" size={size} />
    </Animated.View>
  );
}

/**
 * Une étoile de verre qui jaillit du bas en arc, tourne et file vers la pastille, avec sa traînée (deux reflets plus
 * pâles, en retard). Pilotée par l'horloge de l'écran : rien ne bouge hors de sa fenêtre.
 */
export function FlyingStar(props: FlyingStarProps) {
  const size = props.size ?? 34;
  return (
    <>
      <Ghost {...props} size={size} lag={0.16} alpha={0.18} />
      <Ghost {...props} size={size} lag={0.08} alpha={0.38} />
      <Ghost {...props} size={size} lag={0} alpha={1} />
    </>
  );
}
