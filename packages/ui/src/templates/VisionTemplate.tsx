import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { At } from '../atoms/At';
import { Medallion } from '../atoms/Medallion';
import { Typo } from '../atoms/Typo';
import { BackDisc, BottomBar, CtaButton, Segments, speciesRing } from '../molecules/NightKit';
import { type VisionAxisLine, VisionAxesCard } from '../organisms/VisionAxesCard';
import { Canvas } from './Canvas';

export type { VisionAxisLine };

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
        <VisionAxesCard axes={axes} />
      </At>
      <BottomBar>
        {notice}
        <CtaButton label={primaryLabel} onPress={onPrimary} />
      </BottomBar>
    </Canvas>
  );
}
