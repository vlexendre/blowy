/**
 * Les signaux de soin (docs/adr/0001-plans.md, C3), pur : quatre traits lus dans 28 jours de `care_days`, chacun `null`
 * tant que le minimoa ne sait pas (moins de 7 jours avec un soin). Des tranches seulement, aucune heure exacte, aucun
 * jugement (pas de valeur « néglige »).
 */
import type { CareDayCounts } from '../care';
import { type Day, addDays } from '../days';

export const CARE_STYLE_WINDOW_DAYS = 28;
/** Jours avec au moins un soin sous lesquels aucun trait n'est dit. */
export const CARE_STYLE_MIN_DAYS = 7;
/** `quotidien` : au moins 20 jours sur 28 avec un soin. */
export const CARE_DAILY_DAYS = 20;
/** Geste dominant : 40 % des gestes ou plus. */
export const CARE_GESTURE_SHARE = 0.4;
/** Moment : la tranche qui porte la moitié des gestes ou plus. */
export const CARE_MOMENT_SHARE = 0.5;
/** `devance` : 60 % des gestes Nourrir, Jouer, Sieste donnés avant que le besoin baisse sous 50. */
export const CARE_AHEAD_SHARE = 0.6;

export type CareRhythm = 'quotidien' | 'a_son_heure';
export type CareGesture = 'nourrir' | 'jouer' | 'sieste' | 'calin' | 'un_peu_de_tout';
export type CareMoment = 'matin' | 'journee' | 'soir';
export type CareAttention = 'devance' | 'repond';

export interface CareStyle {
  rythme: CareRhythm | null;
  geste: CareGesture | null;
  moment: CareMoment | null;
  attention: CareAttention | null;
}

export const UNKNOWN_CARE_STYLE: CareStyle = Object.freeze({ rythme: null, geste: null, moment: null, attention: null });
export const CARE_TRAITS = ['rythme', 'geste', 'moment', 'attention'] as const satisfies readonly (keyof CareStyle)[];

/** Traits qui peuvent être dits à autrui (histoire, « pourquoi ») ; `a_son_heure`, `repond`, `un_peu_de_tout` jamais. */
export const SPOKEN_CARE: readonly string[] = ['quotidien', 'devance', 'nourrir', 'jouer', 'sieste', 'calin', 'matin', 'journee', 'soir'];
export const isSpokenCare = (value: string | null): value is string => value !== null && SPOKEN_CARE.includes(value);

const GESTURES: readonly [keyof CareDayCounts, CareGesture][] = [
  ['feed', 'nourrir'],
  ['play', 'jouer'],
  ['nap', 'sieste'],
  ['cuddle', 'calin'],
];
const MOMENTS: readonly [keyof CareDayCounts, CareMoment][] = [
  ['morning', 'matin'],
  ['daytime', 'journee'],
  ['evening', 'soir'],
];

const gesturesOf = (d: CareDayCounts): number => d.feed + d.play + d.nap + d.cuddle;

/** Les quatre traits sur les 28 jours qui finissent `today` (compris). */
export function careStyle(days: readonly (CareDayCounts & { day: Day })[], today: Day): CareStyle {
  const from = addDays(today, -(CARE_STYLE_WINDOW_DAYS - 1));
  const inWindow = days.filter((d) => d.day >= from && d.day <= today && gesturesOf(d) > 0);
  if (new Set(inWindow.map((d) => d.day)).size < CARE_STYLE_MIN_DAYS) return { ...UNKNOWN_CARE_STYLE };
  const sum = (k: keyof CareDayCounts): number => inWindow.reduce((n, d) => n + d[k], 0);
  const total = GESTURES.reduce((n, [k]) => n + sum(k), 0);
  const caredDays = new Set(inWindow.map((d) => d.day)).size;
  const dominant = GESTURES.find(([k]) => sum(k) >= CARE_GESTURE_SHARE * total);
  const slots = MOMENTS.reduce((n, [k]) => n + sum(k), 0);
  const moment = slots > 0 ? MOMENTS.find(([k]) => sum(k) >= CARE_MOMENT_SHARE * slots) : undefined;
  const needy = sum('feed') + sum('play') + sum('nap');
  return {
    rythme: caredDays >= CARE_DAILY_DAYS ? 'quotidien' : 'a_son_heure',
    geste: dominant ? dominant[1] : 'un_peu_de_tout',
    moment: moment ? moment[1] : null,
    attention: needy > 0 && sum('ahead') >= CARE_AHEAD_SHARE * needy ? 'devance' : 'repond',
  };
}
