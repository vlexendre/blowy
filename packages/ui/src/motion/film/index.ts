/**
 * Film d'ouverture : horloge, temps et mesure des titres (purs), contexte de la scène. Les éléments dessinés sont en
 * Skia, dans l'entrée séparée `@blowy/ui/film-skia`.
 */
export { type FilmFrame, FilmProvider, useFilm } from './context';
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
