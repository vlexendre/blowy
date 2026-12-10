import type { Species } from '@blowy/domain';
import { View } from 'react-native';

import { PetImage } from './PetImage';
import { themed } from '../theme';

/**
 * Les minimoas d'une tablée passent la tête au-dessus du bord d'une carte (passe « chaleur ») : décor, jamais touché ;
 * la carte dit déjà qui est là (pile de visages, libellé lu).
 */
export function PetsPeek({ species, size = 56, max = 3 }: { species: readonly Species[]; size?: number; max?: number }) {
  if (species.length === 0) return null;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.row, { top: -Math.round(size * 0.62) }]}>
      {species.slice(0, max).map((s, i) => (
        <PetImage key={`${s}-${i}`} species={s} mood="joie" size={size} style={i > 0 ? { marginLeft: -Math.round(size * 0.22) } : undefined} />
      ))}
    </View>
  );
}

const styles = themed(() => ({
  // Rendu avant la carte (frère précédent) : la carte recouvre le bas des minimoas.
  row: { position: 'absolute', left: 22, flexDirection: 'row' },
}));
