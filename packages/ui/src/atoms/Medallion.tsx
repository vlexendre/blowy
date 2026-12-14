import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { Figure } from './Figure';

export interface MedallionProps {
  species: Species;
  outfit?: Outfit | null;
  /** Diamètre (maquettes : 40, 44, 48, 56, 70, 72, 78, 84). */
  size: number;
  /** Couleur du cercle (défaut : filet du médaillon). */
  ring?: string;
  /** Épaisseur du cercle (défaut 2 ; 4 sur la carte). */
  border?: number;
  /** Décalage du minimoa vers le bas (défaut 6 ; 10 sur la carte). */
  dy?: number;
  /** Image plus haute que le disque (défaut : diamètre − 2 + 10, ou + 14 sur la carte). */
  extra?: number;
  accessibilityLabel?: string;
}

/**
 * Médaillon rond des maquettes W-* : un disque de nuit cerclé, le minimoa en pied posé dedans et rogné par le cercle
 * (le haut du corps et la tête).
 */
export function Medallion({ species, outfit, size, ring = kit.filetMedaillon, border = 2, dy = 6, extra, accessibilityLabel }: MedallionProps) {
  const w = size - border;
  const h = w + (extra ?? 10);
  return (
    <View
      accessible={!!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      style={{ width: size, height: size, borderRadius: size / 2, borderWidth: border, borderColor: ring, backgroundColor: kit.fond, overflow: 'hidden', alignItems: 'center' }}
    >
      <View style={{ marginTop: dy }}>
        <Figure species={species} outfit={outfit} w={w} h={h} flat />
      </View>
    </View>
  );
}
