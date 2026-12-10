import type { Species } from '@blowy/domain';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

import { alpha, color, speciesColor, theme } from '../theme';

/**
 * Lavis chaud du haut des écrans (passe « chaleur ») : la couleur du minimoa, posée légère sur le fond, qui s'efface
 * vers le crème (ou le fond sombre). Décor seul : ni touché, ni lu.
 */
export function WarmWash({ species, height = 320 }: { species: Species; height?: number }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[alpha(speciesColor[species], theme.lavis), alpha(color.night, 0)]}
      style={[StyleSheet.absoluteFill, { height, bottom: undefined }]}
    />
  );
}
