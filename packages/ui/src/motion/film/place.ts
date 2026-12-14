import { type FilmTrack, keyframes } from './timeline';

/** État d'une piste à l'instant `t` : centre en points, échelle, opacité, rotation. */
export function placeAt(t: number, track: FilmTrack, width: number, height: number) {
  'worklet';
  return {
    x: keyframes(t, track.x, 0.5) * width,
    y: keyframes(t, track.y, 0.5) * height,
    s: keyframes(t, track.s, 1),
    o: keyframes(t, track.o, 1),
    r: keyframes(t, track.r, 0),
  };
}
