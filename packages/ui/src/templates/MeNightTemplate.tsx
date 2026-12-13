import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { Medallion } from '../atoms/Medallion';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { ItemRow, NightCard, speciesRing, StatTriple } from '../molecules/NightKit';
import { Canvas } from './Canvas';

export interface MeNightTemplateProps {
  species: Species;
  outfit?: Outfit | null;
  petLabel: string;
  /** « ALEX, 30 ANS » */
  title: string;
  /** « Avec Nino depuis 23 jours » */
  subtitle: string;
  stats: readonly { value: string; label: string }[];
  rows: readonly { key: string; icon: VerreName; title: string; subtitle?: string; onPress: () => void }[];
}

/**
 * Moi (W-B7), au point près : le médaillon de 84 pt cerclé de la couleur du minimoa, le prénom et l'âge en titre de
 * 32 pt, depuis quand, trois chiffres dans une carte à 170, les lignes à objet de verre (44 pt) dans une carte à 290.
 */
export function MeNightTemplate({ species, outfit, petLabel, title, subtitle, stats, rows }: MeNightTemplateProps) {
  const head = (
    <>
      <Glow color={speciesRing[species]} size={420} top={-40} opacity={0.26} />
      <At top={64} left={20} right={20} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Medallion species={species} outfit={outfit} size={84} ring={speciesRing[species]} accessibilityLabel={petLabel} />
        <View style={{ flex: 1, gap: 2 }}>
          <Typo size={32} weight="display" upper accessibilityRole="header">
            {title}
          </Typo>
          <Typo size={14} color={kit.texte2}>
            {subtitle}
          </Typo>
        </View>
      </At>
    </>
  );
  return (
    <Canvas scroll head={head} flowTop={170} gap={12}>
      <StatTriple items={stats} />
      <NightCard gap={4}>
        {rows.map((r) => (
          <ItemRow key={r.key} left={<Verre name={r.icon} size={44} />} title={r.title} subtitle={r.subtitle} chevron onPress={r.onPress} />
        ))}
      </NightCard>
    </Canvas>
  );
}
