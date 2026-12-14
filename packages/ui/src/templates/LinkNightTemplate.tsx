import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { BackDisc, BottomBar, CardLabel, CtaButton, DotPill, NightCard, speciesRing, StatTriple } from '../molecules/NightKit';
import { Canvas } from './Canvas';

export interface LinkNightTemplateProps {
  onBack: () => void;
  backLabel: string;
  /** Options du lien (signaler, bloquer, minimoas, partir) : hors maquette, exigées pour la sécurité. */
  onOptions?: () => void;
  optionsLabel?: string;
  me: { species: Species; outfit?: Outfit | null; label: string };
  them: { species: Species; outfit?: Outfit | null; label: string };
  /** « TOI ET MALIK » */
  title: string;
  /** « Présentés par Nino le 21 novembre » */
  subtitle?: string | null;
  stats: readonly { value: string; label: string }[];
  together?: { label: string; common: readonly string[]; explore?: string | null } | null;
  /** Sous la carte « Vous deux » (état du lien, rappel de sécurité, habitudes communes). */
  below?: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
}

/**
 * Le lien (W-C6), au point près : le halo du minimoa de l'autre, les deux minimoas (140 pt, penchés), « TOI ET
 * MALIK », « Présentés par Nino le … », trois chiffres dans une carte à 374, « Vous deux » (points communs et
 * différence), « Écrire à Malik ».
 */
export function LinkNightTemplate({ onBack, backLabel, onOptions, optionsLabel, me, them, title, subtitle, stats, together, below, primaryLabel, onPrimary }: LinkNightTemplateProps) {
  const head = (
    <>
      <Glow color={speciesRing[them.species]} size={520} top={110} opacity={0.3} />
      <BackDisc onPress={onBack} accessibilityLabel={backLabel} />
      {onOptions ? (
        <At top={58} right={16}>
          <Pressable onPress={onOptions} accessibilityLabel={optionsLabel ?? ''} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: kit.filetTuile, backgroundColor: kit.carte, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={20} height={20} viewBox="0 0 20 20">
              <Circle cx={4} cy={10} r={1.8} fill={kit.blanc} />
              <Circle cx={10} cy={10} r={1.8} fill={kit.blanc} />
              <Circle cx={16} cy={10} r={1.8} fill={kit.blanc} />
            </Svg>
          </Pressable>
        </At>
      ) : null}
      <At top={96} center row>
        <View style={{ marginRight: -10 }}>
          <Figure species={me.species} outfit={me.outfit} w={140} h={180} rotate={-4} accessibilityLabel={me.label} />
        </View>
        <View style={{ marginLeft: -10 }}>
          <Figure species={them.species} outfit={them.outfit} w={140} h={166} rotate={4} accessibilityLabel={them.label} />
        </View>
      </At>
      <At top={292} left={24} right={24}>
        <Typo size={34} weight="display" upper center accessibilityRole="header">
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
    <Canvas scroll head={head} flowTop={374} flowBottom={110} fixed={<BottomBar veil><CtaButton label={primaryLabel} onPress={onPrimary} /></BottomBar>}>
      <StatTriple items={stats} />
      {together ? (
        <NightCard gap={8}>
          <CardLabel>{together.label}</CardLabel>
          {together.common.map((c) => (
            <DotPill key={c} label={c} />
          ))}
          {together.explore ? <DotPill label={together.explore} dot={speciesRing[them.species]} /> : null}
        </NightCard>
      ) : null}
      {below}
    </Canvas>
  );
}
