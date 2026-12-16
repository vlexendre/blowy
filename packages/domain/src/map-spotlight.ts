/**
 * Carte des rencontres (décision du 16 déc. 2026) : chaque jour, cinq personnes de ta zone montrent leur photo nette
 * sur ta carte, les autres restent floues. Seulement parmi celles qui l'acceptent (« Ma photo nette sur la carte ») :
 * le tri est fait avant d'appeler cette règle. Pur : le jour vient de l'horloge de l'API, le hasard d'un hachage.
 * Même personne qui regarde, même jour, mêmes candidates : mêmes cinq (la carte ne change pas à chaque ouverture).
 */
export const MAP_SHARP_PER_DAY = 5;

/** FNV-1a sur 32 bits : rapide, stable, sans dépendance. */
function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Les identifiants des photos nettes du jour pour `viewerId`, tirés parmi `candidates` (au plus `n`). */
export function mapSpotlight(viewerId: string, day: string, candidates: readonly string[], n: number = MAP_SHARP_PER_DAY): string[] {
  return [...new Set(candidates)]
    .filter((id) => id !== viewerId)
    .map((id) => ({ id, k: fnv1a(`${viewerId}|${day}|${id}`) }))
    .sort((a, b) => a.k - b.k || (a.id < b.id ? -1 : 1))
    .slice(0, Math.max(0, n))
    .map((x) => x.id);
}
