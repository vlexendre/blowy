/**
 * Temps d'un film : une seule horloge (millisecondes écoulées depuis le début), et tout le reste en est une fonction
 * pure. Chaque élément calcule son état à l'instant `t` (images clés, ressorts, impulsions) : rien ne dérive, une
 * coupe tombe pile sur le temps fort, et le même `t` donne toujours la même image (tests, captures).
 * Toutes ces fonctions sont des worklets : elles tournent sur le fil de l'interface, à chaque image.
 */

/** Arrivée sur une image clé : courbes simples, ressorts (avec rebond) ou saut sec (`hold`). */
export type FilmEase = 'linear' | 'out' | 'in' | 'inOut' | 'hold' | 'spring' | 'plush' | 'snap';

/** Image clé d'une valeur : à l'instant `t` (ms), la valeur `v`, atteinte avec la courbe `ease` depuis la précédente. */
export interface FilmKey {
  t: number;
  v: number;
  ease?: FilmEase;
}

/** Piste d'un élément placé : centre (`x`, `y` en fraction de l'écran), échelle `s`, opacité `o`, rotation `r` (degrés). */
export interface FilmTrack {
  x?: readonly FilmKey[];
  y?: readonly FilmKey[];
  s?: readonly FilmKey[];
  o?: readonly FilmKey[];
  r?: readonly FilmKey[];
}

/** Ressorts : amortissement, raideur, masse (mêmes unités que Reanimated). */
const SPRINGS = {
  spring: { damping: 12, stiffness: 190, mass: 1 },
  plush: { damping: 8, stiffness: 170, mass: 0.9 },
  snap: { damping: 16, stiffness: 420, mass: 0.7 },
} as const;

export function clamp01(v: number): number {
  'worklet';
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, p: number): number {
  'worklet';
  return a + (b - a) * p;
}

/** Avancement de 0 à 1 entre `from` et `from + duration`. */
export function progress(t: number, from: number, duration: number): number {
  'worklet';
  return duration <= 0 ? (t >= from ? 1 : 0) : clamp01((t - from) / duration);
}

/** Vrai entre `from` (compris) et `to` (exclu) : une coupe sèche. */
export function within(t: number, from: number, to: number): boolean {
  'worklet';
  return t >= from && t < to;
}

/**
 * Ressort amorti lâché de 0 vers 1, sans vitesse initiale, après `ms` millisecondes (forme exacte de l'oscillateur
 * sous-amorti) : dépasse 1 puis revient, comme `withSpring`.
 */
export function springAt(ms: number, damping: number, stiffness: number, mass: number): number {
  'worklet';
  if (ms <= 0) return 0;
  const s = ms / 1000;
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = Math.min(damping / (2 * Math.sqrt(stiffness * mass)), 0.999);
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  const decay = Math.exp(-zeta * w0 * s);
  return 1 - decay * (Math.cos(wd * s) + ((zeta * w0) / wd) * Math.sin(wd * s));
}

/** Courbe d'arrivée, `u` de 0 à 1 sur un segment de `span` ms ; un ressort finit pile à 1 au bout du segment. */
export function eased(ease: FilmEase, u: number, span: number): number {
  'worklet';
  const p = clamp01(u);
  switch (ease) {
    case 'linear':
      return p;
    case 'in':
      return p * p * p;
    case 'inOut':
      return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    case 'hold':
      return p >= 1 ? 1 : 0;
    case 'spring':
    case 'plush':
    case 'snap': {
      const k = SPRINGS[ease];
      const end = springAt(span, k.damping, k.stiffness, k.mass);
      // Ce qui manque au ressort à la fin du segment est rattrapé peu à peu : jamais de saut à l'image clé suivante.
      return springAt(p * span, k.damping, k.stiffness, k.mass) + (1 - end) * p;
    }
    default:
      return 1 - Math.pow(1 - p, 3);
  }
}

/** Valeur d'une piste d'images clés à l'instant `t` (avant la première : sa valeur ; après la dernière : la sienne). */
export function keyframes(t: number, keys: readonly FilmKey[] | undefined, fallback: number): number {
  'worklet';
  if (!keys || keys.length === 0) return fallback;
  const first = keys[0]!;
  if (t <= first.t) return first.v;
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i]!;
    if (t < b.t) {
      const a = keys[i - 1]!;
      const span = b.t - a.t;
      return lerp(a.v, b.v, eased(b.ease ?? 'out', (t - a.t) / span, span));
    }
  }
  return keys[keys.length - 1]!.v;
}

/** Impulsion amortie après un choc (atterrissage, changement de pose) : 1 au choc, oscille et s'éteint. */
export function wobble(ms: number, period: number = 240, decay: number = 120): number {
  'worklet';
  if (ms < 0) return 0;
  return Math.exp(-ms / decay) * Math.cos((ms * 2 * Math.PI) / period);
}

/** Battement régulier : 1 sur le temps, retombe à 0 avant le suivant (pulsation d'un point, d'un halo). */
export function beat(t: number, from: number, to: number, every: number): number {
  'worklet';
  if (t < from || t >= to || every <= 0) return 0;
  const local = (t - from) % every;
  return Math.exp(-local / (every * 0.22));
}

/** Les instants où une suite de coupes change l'aplat plein écran (pour la règle des trois par seconde). */
export function floodChanges(floods: readonly { from: number; to: number; color: string }[]): number[] {
  const times = new Set<number>();
  for (const f of floods) {
    times.add(f.from);
    times.add(f.to);
  }
  // Un aplat qui finit pile quand un autre de la même couleur commence : rien ne change à l'écran.
  const same = (t: number) => floods.some((a) => a.to === t && floods.some((b) => b.from === t && b.color === a.color));
  return [...times].filter((t) => !same(t)).sort((a, b) => a - b);
}

/** Le plus grand nombre de changements d'aplat dans une fenêtre glissante d'une seconde. */
export function maxChangesPerSecond(changes: readonly number[]): number {
  let max = 0;
  for (let i = 0; i < changes.length; i++) {
    let n = 0;
    for (let j = i; j < changes.length && changes[j]! - changes[i]! < 1000; j++) n++;
    max = Math.max(max, n);
  }
  return max;
}
