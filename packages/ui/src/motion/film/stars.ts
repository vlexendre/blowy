/**
 * Partition du film des étoiles (W-B5b), en millisecondes depuis l'ouverture, sur une seule horloge. Pur : les
 * composants en lisent les fenêtres dans des worklets ; même kit que le film d'ouverture (`timeline.ts`).
 * 1. Nino entre en pied et se pose, le halo s'ouvre ; en bas, une pastille par réponse s'allume, l'une après l'autre.
 * 2. Chaque pastille se change en grande étoile de verre qui jaillit en arc (rotation, traînée, étincelles) et frappe
 *    la pastille du total : pulsation, onde, éclats, toucher ; le total roule d'un cran avec un rebond ; Nino saute,
 *    le halo gonfle. 3. « + N ÉTOILES » claque, ses chiffres défilent. 4. Les jauges passent de l'ancienne valeur à
 *    la nouvelle, « plus net » claque à l'arrivée. 5. Éclat final, le bouton monte. Durée : 2,5 à 3,5 s.
 */
export interface StarsTimeline {
  /** Entrée de Nino et ouverture du halo. */
  hero: { start: number; end: number };
  /** Instant où chaque pastille de réponse s'allume. */
  pills: number[];
  /** Départ de chaque étoile (la pastille se change en étoile) et durée d'un vol. */
  starStarts: number[];
  flight: number;
  /** Impact de chaque étoile sur la pastille du total. */
  impacts: number[];
  /** « + N ÉTOILES » : claque, puis les chiffres défilent. */
  slam: { start: number; end: number };
  /** Jauges : de l'ancienne valeur à la nouvelle. */
  gauges: { start: number; end: number };
  /** Éclat final et montée du bouton. */
  finale: { start: number; end: number };
  end: number;
}

/** Étoiles dessinées au plus (au-delà, chaque étoile porte plusieurs réponses : le total roule d'autant). */
export const MAX_FLYING_STARS = 12;
export const STARS_MIN_MS = 2500;
export const STARS_MAX_MS = 3500;
/** Durée d'un rebond (saut de Nino, pulsation de la pastille, claque de « plus net »). */
export const KICK_MS = 420;

export function starsTimeline(stars: number, hasGauges = true): StarsTimeline {
  'worklet';
  const n = Math.max(0, Math.min(MAX_FLYING_STARS, Math.round(stars)));
  const hero = { start: 0, end: 450 };
  const flight = 520;
  const first = 520;
  const light = n <= 1 ? 0 : Math.min(60, 380 / (n - 1));
  // Les vols se suivent, d'autant plus serrés qu'il y en a (une rafale à 12) : tout tient en 3,5 s.
  const stagger = n <= 1 ? 0 : Math.min(150, 780 / (n - 1));
  const pills: number[] = [];
  const starStarts: number[] = [];
  const impacts: number[] = [];
  for (let i = 0; i < n; i++) {
    pills.push(Math.round(120 + i * light));
    starStarts.push(Math.round(first + i * stagger));
    impacts.push(Math.round(first + i * stagger + flight));
  }
  const last = n > 0 ? impacts[n - 1]! : hero.end + 200;
  const slam = { start: last + 80, end: last + 80 + 380 };
  const gauges = hasGauges ? { start: slam.start + 300, end: slam.start + 300 + 580 } : { start: slam.end, end: slam.end };
  const finaleStart = Math.max(gauges.end, slam.end);
  const end = Math.max(STARS_MIN_MS, finaleStart + 300 + KICK_MS);
  return { hero, pills, starStarts, flight, impacts, slam, gauges, finale: { start: end - 300 - KICK_MS, end: end - KICK_MS }, end };
}

/** Avancement (0 à 1) de `t` dans la fenêtre `[start, end]`. */
export function span(t: number, start: number, end: number): number {
  'worklet';
  if (end <= start) return t >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (t - start) / (end - start)));
}

/**
 * Rebond franc après un choc à `at` : 1 au choc, oscille, et s'annule exactement après `len` ms (l'état de repos est
 * strictement celui de la maquette).
 */
export function kick(t: number, at: number, len: number = KICK_MS): number {
  'worklet';
  const d = t - at;
  if (d < 0 || d >= len) return 0;
  return Math.exp(-d / (len * 0.28)) * Math.cos((d * 2 * Math.PI) / (len * 0.55)) * (1 - d / len);
}

/** Nombre d'impacts déjà passés à l'instant `t`. */
export function impactsBefore(t: number, impacts: readonly number[]): number {
  'worklet';
  let k = 0;
  for (let i = 0; i < impacts.length; i++) if (t >= impacts[i]!) k++;
  return k;
}

/**
 * Total affiché sur la pastille après `k` impacts sur `n` : de `from` à `to`, d'un cran par impact (le dernier impact
 * pose exactement `to`, même quand une étoile porte plusieurs réponses).
 */
export function totalAfter(k: number, n: number, from: number, to: number): number {
  'worklet';
  if (n <= 0) return to;
  return Math.round(from + ((to - from) * Math.min(k, n)) / n);
}
