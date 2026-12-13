/** Film d'ouverture : primitives calées sur une horloge unique (voir `timeline.ts`). */
export { type FilmFrame, FilmProvider, useFilm } from './context';
export { balanceLines, displayEm, type FitOptions, fitDisplaySize } from './fit';
export { FilmFlood, type FilmFloodProps } from './FilmFlood';
export { FilmGlow, type FilmGlowProps } from './FilmGlow';
export { FilmLines, type FilmLinesProps } from './FilmLines';
export { FilmPet, type FilmPetProps, type FilmPose } from './FilmPet';
export { FilmRise, type FilmRiseProps } from './FilmRise';
export { FilmSlam, type FilmSlamProps } from './FilmSlam';
export { FilmText, type FilmTextProps } from './FilmText';
export { FilmTicker, type FilmTickerProps } from './FilmTicker';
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
