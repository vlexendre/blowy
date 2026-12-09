import { View } from 'react-native';

import { PetBadge } from '../atoms/PetBadge';
import { Text } from '../atoms/Text';
import { color, petTint, radius, themed } from '../theme';
import type { PetLook } from '../types';

export interface MinimoaSaysProps {
  pet: PetLook;
  /** Surtitre (« Pourquoi Nino te le montre »), aligné sur le bord de la bulle. */
  kicker?: string;
  line: string;
}

/** Le minimoa explique en une phrase, dans une bulle blanche (« Pourquoi Nino te le montre »). */
export function MinimoaSays({ pet, kicker, line }: MinimoaSaysProps) {
  return (
    <View style={styles.row} accessible accessibilityLabel={kicker ? `${kicker}. ${line}` : line}>
      <PetBadge species={pet.species} outfit={pet.outfit} size={40} background={petTint[pet.species]} style={styles.avatar} />
      <View style={styles.col}>
        {kicker ? (
          <Text variant="bodyBold" size={15} muted>
            {kicker}
          </Text>
        ) : null}
        <View style={styles.bubble}>
          <Text size={16}>{line}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  avatar: { marginBottom: 2 },
  col: { flexShrink: 1, gap: 6 },
  bubble: { alignSelf: 'flex-start', backgroundColor: color.panel, borderRadius: radius.compact, paddingVertical: 10, paddingHorizontal: 14 },
}));
