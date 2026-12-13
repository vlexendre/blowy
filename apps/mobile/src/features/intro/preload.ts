import { petBodyImage, petImage, type Src } from '@blowy/ui';
import type { Species } from '@blowy/domain';
import { Asset } from 'expo-asset';
import { Image } from 'expo-image';

import type { IntroPose } from './partition';

/** Image d'une pose du film : `debout` et `cote` sont les corps entiers d'illustration, les autres les poses du pack. */
export function introPoseImage(species: Species, pose: IntroPose): Src {
  return pose === 'debout' || pose === 'cote' ? petImage(species, pose) : petBodyImage(species, pose);
}

/**
 * Charge et décode les images du film avant le départ (l'écran de lancement reste affiché pendant ce temps) ; au
 * bout de `timeoutMs`, rend la main quoi qu'il arrive.
 */
export async function preloadImages(sources: readonly Src[], timeoutMs: number): Promise<void> {
  const work = (async () => {
    const assets = await Asset.loadAsync([...new Set(sources)]);
    const uris = assets.map((a) => a.localUri ?? a.uri).filter((u): u is string => !!u);
    if (uris.length) await Image.prefetch(uris, 'memory');
  })().catch(() => undefined);
  await Promise.race([work, new Promise<void>((resolve) => setTimeout(resolve, timeoutMs))]);
}
