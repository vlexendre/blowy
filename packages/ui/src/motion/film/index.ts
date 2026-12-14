/**
 * Kit des films (un seul) : horloge, temps et mesure des titres (purs), contexte de la scène ; film des étoiles
 * (W-B5b, gain d'un soin) en Reanimated : étoile de verre volante, éclats, onde, compteur roulant. Les éléments du
 * film d'ouverture sont dessinés en Skia, dans l'entrée séparée `@blowy/ui/film-skia`.
 */
export { type FilmFrame, FilmProvider, useFilm } from './context';
export { Sparks, type SparksProps, ShockRing, type ShockRingProps } from './bursts';
export { FlyingStar, type FlyingStarProps } from './GlassStar';
export { RollingNumber, type RollingNumberProps } from './RollingNumber';
export { impactsBefore, kick, KICK_MS, MAX_FLYING_STARS, span, STARS_MAX_MS, STARS_MIN_MS, starsTimeline, type StarsTimeline, totalAfter } from './stars';
export { balanceLines, capEm, displayEm, type FaceName, type FitOptions, fitDisplaySize } from './fit';
export {
  beat,
  clamp01,
  eased,
  type FilmEase,
  type FilmKey,
  type FilmTrack,
  floodChanges,
  keyframes,
  lerp,
  maxChangesPerSecond,
  progress,
  springAt,
  within,
  wobble,
} from './timeline';
