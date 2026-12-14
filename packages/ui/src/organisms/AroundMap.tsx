/**
 * Carte réelle d'« Autour de toi » : sur le web, `react-native-maps` n'existe pas ; `AroundTemplate` garde son plan
 * dessiné (`HAS_REAL_MAP` faux). Sur iPhone et Android : `AroundMap.native.tsx`.
 */
import type { AroundMapProps } from './AroundMap.types';

export type { AroundMapProps, GeoPoint } from './AroundMap.types';

export const HAS_REAL_MAP = false;

export function AroundMap(_props: AroundMapProps) {
  return null;
}
