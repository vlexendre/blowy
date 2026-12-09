import { View } from 'react-native';

import { PetBadge } from '../atoms/PetBadge';
import { Text } from '../atoms/Text';
import { color, petTint, radius, themed } from '../theme';
import type { PetLook } from '../types';

export interface MinimoaSaysProps {
  pet: PetLook;
  /** Surtitre (« Pourquoi Nino te le montre »). */
  kicker?: string;
  line: string;
}

/** Le minimoa explique en une phrase, dans une bulle blanche (« Pourquoi Nino te le montre »). */
export function MinimoaSays({ pet, kicker, line }: MinimoaSaysProps) {
  return (
    <View style={styles.wrap} accessible accessibilityLabel={kicker ? `${kicker}. ${line}` : line}>
      {kicker ? (
        <Text variant="bodyBold" size={15} muted style={styles.kicker}>
          {kicker}
        </Text>
      ) : null}
      <View style={styles.row}>
        <PetBadge species={pet.species} outfit={pet.outfit} size={40} background={petTint[pet.species]} />
        <View style={styles.bubble}>
          <Text size={16}>{line}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = themed(() => ({
  wrap: { gap: 6 },
  kicker: { marginLeft: 48 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bubble: { flexShrink: 1, backgroundColor: color.panel, borderRadius: radius.compact, paddingVertical: 10, paddingHorizontal: 14 },
}));
