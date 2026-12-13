import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { At } from '../atoms/At';
import { Medallion } from '../atoms/Medallion';
import { Typo } from '../atoms/Typo';
import { BackDisc, BottomBar, CtaButton, NightCard, Segments, speciesRing } from '../molecules/NightKit';
import { Canvas } from './Canvas';

export interface VisionAxisLine {
  key: string;
  name: string;
  low: string;
  high: string;
  /** De −100 à 100. */
  value: number;
  accessibilityLabel: string;
}

export interface VisionTemplateProps {
  onBack: () => void;
  backLabel: string;
  segments?: { done: number; total: number; label?: string };
  species: Species;
  title: string;
  subtitle: string;
  axes: readonly VisionAxisLine[];
  primaryLabel: string;
  onPrimary: () => void;
  /** Au-dessus du bouton (erreur d'enregistrement). */
  notice?: React.ReactNode;
}

/**
 * Ta vision (W-A4) : le minimoa en médaillon de 72 pt, « TA VISION », « Indicatif. Elle s’affine avec toi. », une
 * carte de cinq axes (piste de 10 pt, point jaune de 18), les deux pôles dessous, « C’est moi ».
 */
export function VisionTemplate({ onBack, backLabel, segments, species, title, subtitle, axes, primaryLabel, onPrimary, notice }: VisionTemplateProps) {
  return (
    <Canvas>
      <BackDisc onPress={onBack} accessibilityLabel={backLabel} />
      {segments ? <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} /> : null}
      <At top={120} left={20} right={20} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Medallion species={species} size={72} ring={speciesRing[species]} />
        <View style={{ flex: 1 }}>
          <Typo size={30} weight="display" upper accessibilityRole="header">
            {title}
          </Typo>
          <Typo size={14} color={kit.texte2} style={{ marginTop: 6 }}>
            {subtitle}
          </Typo>
        </View>
      </At>
      <At top={214} left={16} right={16}>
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
      </At>
      <BottomBar>
        {notice}
        <CtaButton label={primaryLabel} onPress={onPrimary} />
      </BottomBar>
    </Canvas>
  );
}
