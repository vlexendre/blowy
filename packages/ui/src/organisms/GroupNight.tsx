import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { Medallion } from '../atoms/Medallion';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { CountChip, NightCard } from '../molecules/NightKit';

export interface GroupNightCardProps {
  icon: VerreName;
  name: string;
  line: string;
  /** Série du groupe (flamme) ou « 2 sur 3 » (en formation). */
  streak?: { label: string; accessibilityLabel: string } | null;
  seats?: string | null;
  species: readonly Species[];
  onPress: () => void;
  accessibilityLabel: string;
}

/** Un groupe (W-C7) : objet de verre de l'habitude, nom, membres et jours tenus, pastille de série ou « 2 sur 3 », médaillons. */
export function GroupNightCard({ icon, name, line, streak, seats, species, onPress, accessibilityLabel }: GroupNightCardProps) {
  return (
    <Pressable onPress={onPress} scaleTo={0.99} accessibilityLabel={accessibilityLabel}>
      <NightCard padding={14} paddingLeft={10} gap={10}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
          <Verre name={icon} size={52} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Typo size={16} weight={700}>
              {name}
            </Typo>
            <Typo size={13} color={kit.texte2}>
              {line}
            </Typo>
          </View>
          {streak ? <CountChip icon="flamme" label={streak.label} accessibilityLabel={streak.accessibilityLabel} /> : null}
          {seats ? (
            <View style={{ height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: kit.surface, justifyContent: 'center' }}>
              <Typo size={14} weight={700} color={kit.texte2}>
                {seats}
              </Typo>
            </View>
          ) : null}
        </View>
        {species.length ? (
          <View style={{ flexDirection: 'row', paddingLeft: 64 }}>
            {species.slice(0, 6).map((s, i) => (
              <View key={i} style={{ marginLeft: i ? -12 : 0 }}>
                <Medallion species={s} size={40} />
              </View>
            ))}
          </View>
        ) : null}
      </NightCard>
    </Pressable>
  );
}
