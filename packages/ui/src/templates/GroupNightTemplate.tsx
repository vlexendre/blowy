import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { Medallion } from '../atoms/Medallion';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { BackDisc, BottomBar, CtaButton, ItemRow, NightCard, speciesRing } from '../molecules/NightKit';
import { Canvas } from './Canvas';

export interface GroupNightMember {
  key: string;
  name: string;
  line?: string;
  status?: string | null;
  done?: boolean;
  species: Species;
  outfit?: Outfit | null;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export interface GroupNightTemplateProps {
  onBack: () => void;
  backLabel: string;
  icon: VerreName;
  /** Couleur du halo (celle de l'objet de l'habitude). */
  glow: string;
  title: string;
  subtitle?: string | null;
  members: readonly GroupNightMember[];
  write: { label: string; onPress: () => void };
  done?: { label: string; onPress: () => void; disabled?: boolean; loading?: boolean } | null;
  /** Sous les membres, dans le défilement (inviter, jokers, semaine, renommer, quitter, signaler). */
  below?: ReactNode;
}

/**
 * Un groupe (W-C8), au point près : l'objet de verre de l'habitude (120 pt) sur son halo, « GROUPE SPORT », « 9 jours
 * tenus ensemble · … », la carte des membres (médaillon, « Fait aujourd’hui », « Fait » ou « En attente »), « Écrire
 * au groupe » et « Fait aujourd’hui ».
 */
export function GroupNightTemplate({ onBack, backLabel, icon, glow, title, subtitle, members, write, done, below }: GroupNightTemplateProps) {
  const head = (
    <>
      <Glow color={glow} size={460} top={60} opacity={0.3} />
      <BackDisc onPress={onBack} accessibilityLabel={backLabel} />
      <At top={84} center>
        <Verre name={icon} size={120} float />
      </At>
      <At top={214} left={24} right={24}>
        <Typo size={36} weight="display" upper center accessibilityRole="header">
          {title}
        </Typo>
        {subtitle ? (
          <Typo size={14} color={kit.texte2} center style={{ marginTop: 6 }}>
            {subtitle}
          </Typo>
        ) : null}
      </At>
    </>
  );
  return (
    <Canvas
      scroll
      head={head}
      flowTop={296}
      // Les deux boutons du bas (56 pt à 34 du bas) gardent leur place : le défilement s'arrête au-dessus.
      reserveBottom={34 + 56 + 12}
      flowBottom={24}
      fixed={
        <BottomBar row veil>
          <CtaButton label={write.label} tone="outline" flex onPress={write.onPress} />
          {done ? <CtaButton label={done.label} tone={done.disabled ? 'muted' : 'primary'} size={16} weight={700} flex onPress={done.onPress} disabled={false} loading={done.loading} /> : null}
        </BottomBar>
      }
    >
      <NightCard gap={2}>
        {members.map((m) => (
          <ItemRow
            key={m.key}
            left={<Medallion species={m.species} outfit={m.outfit} size={48} ring={m.done ? speciesRing[m.species] : kit.filetMedaillon} />}
            title={m.name}
            subtitle={m.line}
            onPress={m.onPress}
            accessibilityLabel={m.accessibilityLabel}
            right={
              m.status ? (
                <Typo size={13} weight={700} color={m.done ? kit.jaune : kit.texte2}>
                  {m.status}
                </Typo>
              ) : undefined
            }
          />
        ))}
      </NightCard>
      {below ? <View style={{ gap: 12, marginTop: 12 }}>{below}</View> : null}
    </Canvas>
  );
}
