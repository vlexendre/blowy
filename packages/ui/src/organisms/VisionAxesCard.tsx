import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { Typo } from '../atoms/Typo';
import { NightCard } from '../molecules/NightKit';

export interface VisionAxisLine {
  key: string;
  name: string;
  low: string;
  high: string;
  /** De −100 à 100. */
  value: number;
  accessibilityLabel: string;
}

/** Les cinq axes de la vision (W-A4) : nom, piste de 10 pt et point jaune de 18, les deux pôles dessous. */
export function VisionAxesCard({ axes }: { axes: readonly VisionAxisLine[] }) {
  return (
    <NightCard>
      <View style={{ gap: 18 }}>
        {axes.map((a) => (
          <View key={a.key} style={{ gap: 6 }} accessible accessibilityRole="image" accessibilityLabel={a.accessibilityLabel}>
            <Typo size={15} weight={700}>
              {a.name}
            </Typo>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: kit.surface }}>
              <View
                style={{
                  position: 'absolute',
                  left: `${(Math.max(-100, Math.min(100, a.value)) + 100) / 2}%`,
                  marginLeft: -9,
                  top: -4,
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: kit.jaune,
                  borderWidth: 3,
                  borderColor: kit.fond,
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Typo size={13} color={kit.texte2}>
                {a.low}
              </Typo>
              <Typo size={13} color={kit.texte2} style={{ textAlign: 'right' }}>
                {a.high}
              </Typo>
            </View>
          </View>
        ))}
      </View>
    </NightCard>
  );
}
