/**
 * Bilan des réponses (W-B5b) : ce que la fin du test de vision ou des questions du jour laisse à l'écran suivant.
 * Toutes les valeurs sont réelles : étoiles gagnées (règle du domaine ou réponse du serveur), confiance des axes avant
 * et après (calcul de la vision), total d'étoiles seulement s'il est connu.
 */
import type { AxisConfidences } from '@blowy/contract';
import { type VisionAxis, VISION_AXES, sharperAxes, visionSharpness } from '@blowy/domain';
import { create } from 'zustand';

export interface BilanData {
  answers: number;
  stars: number;
  before: AxisConfidences;
  after: AxisConfidences;
  /** Total d'étoiles avant / après, s'il est connu (sinon la pastille compte le gain seul). */
  total: { from: number; to: number } | null;
  /** Où aller après « Continuer ». */
  next: string;
}

export const useBilan = create<{ data: BilanData | null; set: (d: BilanData) => void; clear: () => void }>((set) => ({
  data: null,
  set: (data) => set({ data }),
  clear: () => set({ data: null }),
}));

/** Les axes à montrer : ceux qui ont gagné en netteté, les plus nets d'abord, trois au plus (la carte tient au-dessus du bouton). */
export function movedAxes(before: AxisConfidences, after: AxisConfidences, max = 3): VisionAxis[] {
  return sharperAxes(before, after)
    .sort((a, b) => after[b] - before[b] - (after[a] - before[a]) || VISION_AXES.indexOf(a) - VISION_AXES.indexOf(b))
    .slice(0, max);
}

export const sharpnessOf = (c: AxisConfidences): number => visionSharpness(c);
export const ZERO_CONFIDENCES: AxisConfidences = { foyer: 0, ancrage: 0, elan: 0, rythme: 0, cap: 0 };
