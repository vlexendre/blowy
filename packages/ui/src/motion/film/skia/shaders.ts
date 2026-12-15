import { Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';

/**
 * Shaders SkSL du film. Compilés à la première demande (sur le web, CanvasKit doit être chargé avant).
 * - `grain` : grain de pellicule, une graine par image.
 * - `liquid` : aplat qui jaillit d'un point en goutte dont le bord ondule (transition liquide).
 */
const SOURCES = {
  grain: `
uniform float2 size;
uniform float seed;
uniform float amount;
half4 main(float2 p) {
  float2 q = floor(p / 2.0);
  float n = fract(sin(dot(q + float2(seed * 17.13, seed * 3.71), float2(12.9898, 78.233))) * 43758.5453);
  float v = (n - 0.5) * amount;
  float c = v > 0.0 ? 1.0 : 0.0;
  float a = abs(v);
  return half4(half3(c * a), a);
}`,
  liquid: `
uniform float2 center;
uniform float radius;
uniform float wobble;
uniform float phase;
uniform float4 color;
half4 main(float2 p) {
  float2 d = p - center;
  float a = atan(d.y, d.x);
  float r = radius + wobble * (0.6 * sin(a * 5.0 + phase) + 0.4 * sin(a * 9.0 - phase * 1.7));
  float e = clamp(r - length(d) + 0.5, 0.0, 1.0);
  return half4(color * e);
}`,
} as const;

const cache = new Map<keyof typeof SOURCES, SkRuntimeEffect>();

export function filmShader(name: keyof typeof SOURCES): SkRuntimeEffect {
  let effect = cache.get(name);
  if (!effect) {
    const made = Skia.RuntimeEffect.Make(SOURCES[name]);
    // Un shader qui ne compile pas est une erreur de développement (aucun texte vu par les gens).
    if (!made) throw new Error(`filmShader:${name}`);
    effect = made;
    cache.set(name, effect);
  }
  return effect;
}

/** Compile tous les shaders du film d'avance (pendant le chargement) : un échec y est rattrapé, jamais au dessin. */
export function warmFilmShaders(): void {
  for (const name of Object.keys(SOURCES) as (keyof typeof SOURCES)[]) filmShader(name);
}

/** Couleur `#RRGGBB` en flottants (pour un uniforme `float4`, alpha 1). */
export function rgba(hex: string, alpha = 1): number[] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha];
}
