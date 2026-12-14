import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { BottomBar, CtaButton, DotPill, NightCard, speciesRing } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { Canvas } from './Canvas';

export interface PresentTemplateProps {
  kicker: string;
  /** « SUZIE ET LÉA » */
  title: string;
  me: { species: Species; outfit?: Outfit | null; label: string } | null;
  them: { species: Species; outfit?: Outfit | null; label: string };
  /** « 86 % » et « même vision », seulement avec l'explication (jamais un chiffre seul). */
  match?: { value: string; label: string; accessibilityLabel: string } | null;
  /** La carte : visage flou, « Léa, 29 ans », « Dans ton quartier · visage flou jusqu’au lien ». */
  person: { name: string; line: string; blurredUrl?: string | null; onPress?: () => void; accessibilityHint?: string };
  /** Trois points communs (puce jaune) et une différence (pointillés, puce rose). */
  common: readonly string[];
  explore?: string | null;
  /** Sans explication : une ligne honnête à la place des puces. */
  note?: string | null;
  secondary: { label: string; onPress: () => void; disabled?: boolean };
  primary: { label: string; onPress: () => void; loading?: boolean; disabled?: boolean };
  /** Sous la carte (bannière d'erreur, limite de coucous). */
  below?: ReactNode;
}

/** Visage d'avant le lien : la vignette très floue du serveur, sinon un disque flou aux teintes de peau neutres. */
function BlurredFace({ url }: { url?: string | null }) {
  if (url) return <Image source={{ uri: url }} blurRadius={6} style={{ width: 52, height: 52, borderRadius: 26 }} contentFit="cover" />;
  const [a, b, c] = kit.flou;
  return (
    <Svg width={52} height={52}>
      <Defs>
        <RadialGradient id="flou" cx="50%" cy="38%" r="50%">
          <Stop offset="0.22" stopColor={a} />
          <Stop offset="0.46" stopColor={b} />
          <Stop offset="0.78" stopColor={c} />
          <Stop offset="1" stopColor={c} stopOpacity={0.4} />
        </RadialGradient>
      </Defs>
      <Circle cx={26} cy={26} r={26} fill="url(#flou)" />
    </Svg>
  );
}

/**
 * Nino te présente (W-Presente), au point près : les deux halos, « Nino te présente » / « SUZIE ET LÉA », les deux
 * minimoas côte à côte (170 pt, penchés), l'étiquette blanche penchée « 86 % même vision » sur leurs pieds, la carte
 * (visage flou, prénom et âge, la ligne), trois points communs et la différence en pointillés, « Passer » et
 * « Dire bonjour ».
 */
export function PresentTemplate({ kicker, title, me, them, match, person, common, explore, note, secondary, primary, below }: PresentTemplateProps) {
  const card = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <BlurredFace url={person.blurredUrl} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Typo size={18} weight="display" leading={1.2}>
          {person.name}
        </Typo>
        <Typo size={13} color={kit.texte2}>
          {person.line}
        </Typo>
      </View>
    </View>
  );
  return (
    <Canvas scroll flowTop={404} flowBottom={110} head={
      <>
        {me ? <Glow color={speciesRing[me.species]} size={420} top={60} left={-120} opacity={0.34} /> : null}
        <Glow color={speciesRing[them.species]} size={420} top={60} right={-120} opacity={0.38} />
        <At top={62} left={20} right={20} style={{ alignItems: 'center', gap: 4 }}>
          <Typo size={13} weight={600} color={kit.texte2} center>
            {kicker}
          </Typo>
          <Typo size={34} weight="display" upper center accessibilityRole="header">
            {title}
          </Typo>
        </At>
        <At top={138} center row>
          {me ? (
            <View style={{ marginRight: -14 }}>
              <Figure species={me.species} outfit={me.outfit} w={170} h={219} rotate={-4} animated accessibilityLabel={me.label} />
            </View>
          ) : null}
          <View style={{ marginLeft: me ? -14 : 0 }}>
            <Figure species={them.species} outfit={them.outfit} w={170} h={224} rotate={4} animated accessibilityLabel={them.label} />
          </View>
        </At>
        {match ? (
          <At top={330} center>
            <Appear delay={200} distance={6}>
              <View accessible accessibilityLabel={match.accessibilityLabel} style={{ transform: [{ rotate: '-3deg' }], backgroundColor: kit.blanc, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Typo size={34} weight="display" color={kit.encreJaune} leading={1.1}>
                  {match.value}
                </Typo>
                <Typo size={14} weight={700} color={kit.encreJaune}>
                  {match.label}
                </Typo>
              </View>
            </Appear>
          </At>
        ) : null}
      </>
    } fixed={
      <BottomBar row veil>
        <CtaButton label={secondary.label} tone="outline" weight={600} width={96} onPress={secondary.onPress} disabled={secondary.disabled} />
        <CtaButton label={primary.label} flex onPress={primary.onPress} loading={primary.loading} disabled={primary.disabled} />
      </BottomBar>
    }>
      <NightCard gap={12}>
        {person.onPress ? (
          <Pressable onPress={person.onPress} scaleTo={1} dimTo={0.7} accessibilityLabel={`${person.name}. ${person.line}`} accessibilityHint={person.accessibilityHint}>
            {card}
          </Pressable>
        ) : (
          <View accessible accessibilityLabel={`${person.name}. ${person.line}`}>
            {card}
          </View>
        )}
        {common.length || explore ? (
          <View style={{ gap: 8 }}>
            {common.map((c) => (
              <DotPill key={c} label={c} />
            ))}
            {explore ? <DotPill label={explore} dot={kit.rose} dashed /> : null}
          </View>
        ) : note ? (
          <Typo size={15} color={kit.texte2}>
            {note}
          </Typo>
        ) : null}
      </NightCard>
      {below}
    </Canvas>
  );
}
