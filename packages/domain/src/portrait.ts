/**
 * Le portrait de l'inscription (W-A4) : les axes nets d'une vision, dans un ordre fixe, trois au plus (pur).
 * Un axe est net quand le minimoa en est assez sûr pour le dire : penchant d'au moins `LEAN_CLEAR` et confiance d'au
 * moins `LEAN_MIN_CONFIDENCE` (`axisLean`, la même règle que partout). Les phrases vivent dans `packages/content`.
 */
import { type AxisReading, LEAN_CLEAR, LEAN_MIN_CONFIDENCE, VISION_AXES, type VisionAxis, type VisionProfile, axisLean } from './vision';

/** Ordre des fragments dans la phrase : « Une vie <ancrage>, <foyer>, <élan>… ». */
export const PORTRAIT_ORDER: readonly VisionAxis[] = ['ancrage', 'foyer', 'elan', 'rythme', 'cap'];
export const PORTRAIT_MAX = 3;

export type PortraitPole = 'low' | 'high';
export interface PortraitPart {
  axis: VisionAxis;
  pole: PortraitPole;
}

export const isClearAxis = (r: AxisReading): boolean =>
  axisLean(r).strength !== 'light' && Math.abs(r.value) >= LEAN_CLEAR && r.confidence >= LEAN_MIN_CONFIDENCE;

/** Les axes nets (au plus trois, dans l'ordre du portrait) et les axes encore flous (dans l'ordre des axes). */
export function portraitOf(profile: VisionProfile): { parts: PortraitPart[]; vague: VisionAxis[] } {
  const clear = PORTRAIT_ORDER.filter((a) => isClearAxis(profile[a]));
  const parts = clear.slice(0, PORTRAIT_MAX).map((axis) => ({ axis, pole: (profile[axis].value > 0 ? 'high' : 'low') as PortraitPole }));
  const shown = new Set(parts.map((p) => p.axis));
  return { parts, vague: VISION_AXES.filter((a) => !shown.has(a) && !clear.includes(a)) };
}
