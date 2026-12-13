import { petBodyImage, petImage, type Src } from '@blowy/ui';
import type { Species } from '@blowy/domain';

import type { IntroPose } from './partition';

/** Image d'une pose du film : `debout` et `cote` sont les corps entiers d'illustration, les autres les poses du pack. */
export function introPoseImage(species: Species, pose: IntroPose): Src {
  return pose === 'debout' || pose === 'cote' ? petImage(species, pose) : petBodyImage(species, pose);
}
