/**
 * Les étoiles : l'attention portée à son minimoa (pur, sans horloge). Répondre et s'occuper de lui font monter les
 * étoiles ; elles ne s'achètent pas, ne se dépensent pas et ne débloquent rien.
 * - une réponse (test de vision, questions du jour ; « je passe » ne compte pas) : `STARS_PER_ANSWER` ;
 * - un geste de soin accepté : `STARS_PER_CARE`, au plus une fois par geste et par jour.
 */
import type { CareAction } from './care';
import { type VisionProfile, VISION_AXES, type VisionAxis } from './vision';

export const STARS_PER_ANSWER = 3;
export const STARS_PER_CARE = 10;

/** Étoiles de `answered` réponses enregistrées (les « je passe » ne sont pas comptés par l'appelant). */
export const starsForAnswers = (answered: number): number => Math.max(0, Math.floor(answered)) * STARS_PER_ANSWER;

/**
 * Étoiles d'un geste de soin accepté : `STARS_PER_CARE` si c'est le premier geste de ce type aujourd'hui
 * (`sameGestureToday` = nombre de ces gestes déjà acceptés ce jour, celui-ci exclu), sinon 0.
 */
export const starsForCare = (_action: CareAction, sameGestureToday: number): number => (sameGestureToday <= 0 ? STARS_PER_CARE : 0);

/** Confiance de chaque axe (0 à 100), telle que le calcul de la vision la donne. */
export const axisConfidences = (profile: VisionProfile): Record<VisionAxis, number> =>
  Object.fromEntries(VISION_AXES.map((a) => [a, profile[a].confidence])) as Record<VisionAxis, number>;

/** « Ta vision est nette à N % » : moyenne des confiances des cinq axes, arrondie. */
export const visionSharpness = (profile: VisionProfile | Record<VisionAxis, number>): number => {
  const c = (a: VisionAxis): number => {
    const v = (profile as Record<VisionAxis, number | { confidence: number }>)[a];
    return typeof v === 'number' ? v : v.confidence;
  };
  return Math.round(VISION_AXES.reduce((n, a) => n + c(a), 0) / VISION_AXES.length);
};

/** Axes dont la confiance a monté entre deux lectures (« plus net »), dans l'ordre des axes. */
export const sharperAxes = (before: Record<VisionAxis, number>, after: Record<VisionAxis, number>): VisionAxis[] =>
  VISION_AXES.filter((a) => after[a] > before[a]);
