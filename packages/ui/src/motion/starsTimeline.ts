/**
 * Le film des étoiles (W-B5b), en millisecondes depuis l'ouverture, sur une seule horloge. Pur : les composants en
 * lisent les fenêtres dans des worklets, le film image par image s'en sert pour piloter l'horloge.
 * 1. le minimoa entre en rebond et le halo s'ouvre ; 2. une étoile par réponse jaillit du bas et frappe la pastille,
 * l'une après l'autre (le total roule d'un cran à chaque impact) ; 3. « + N ÉTOILES » claque ; 4. les jauges passent
 * de l'ancienne à la nouvelle valeur ; 5. éclat final, le bouton monte. Durée totale entre 2,5 et 3 s.
 */
export interface StarsTimeline {
  /** Entrée du minimoa et ouverture du halo. */
  hero: { start: number; end: number };
  /** Départ de chaque étoile et durée d'un vol. */
  starStarts: number[];
  flight: number;
  /** Impact de chaque étoile sur la pastille. */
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
export const STARS_MAX_MS = 3000;

export function starsTimeline(stars: number, hasGauges = true): StarsTimeline {
  'worklet';
  const n = Math.max(0, Math.min(MAX_FLYING_STARS, Math.round(stars)));
  const hero = { start: 0, end: 520 };
  const flight = 560;
  const first = 380;
  // Les vols se suivent, d'autant plus serrés qu'il y en a : la dernière frappe arrive avant 1,9 s.
  const stagger = n <= 1 ? 0 : Math.min(140, (1900 - first - flight) / (n - 1));
  const starStarts: number[] = [];
  const impacts: number[] = [];
  for (let i = 0; i < n; i++) {
    starStarts.push(Math.round(first + i * stagger));
    impacts.push(Math.round(first + i * stagger + flight));
  }
  const last = n > 0 ? impacts[n - 1]! : hero.end;
  const slam = { start: last + 60, end: last + 60 + 420 };
  const gauges = hasGauges ? { start: slam.start + 260, end: slam.start + 260 + 620 } : { start: slam.end, end: slam.end };
  const finaleStart = Math.max(gauges.end, slam.end);
  const end = Math.min(STARS_MAX_MS, Math.max(STARS_MIN_MS, finaleStart + 320));
  return { hero, starStarts, flight, impacts, slam, gauges, finale: { start: end - 320, end }, end };
}

/** Avancement (0 à 1) de `t` dans une fenêtre. */
export function within(t: number, start: number, end: number): number {
  'worklet';
  if (end <= start) return t >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (t - start) / (end - start)));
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
