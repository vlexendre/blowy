import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { Medallion } from '../atoms/Medallion';
import { Typo } from '../atoms/Typo';
import { BottomBar, CtaButton, Segments, speciesRing } from '../molecules/NightKit';
import { PopIn } from '../motion/PopIn';
import { Canvas } from './Canvas';

export interface ProofTemplateProps {
  segments: { done: number; total: number; label?: string };
  /** Ton minimoa, au centre. */
  me: Species;
  /** Les espèces des vraies personnes compatibles (quatre au plus autour de toi) ; jamais un visage. */
  others: readonly Species[];
  /** Le vrai nombre, en grand, puis la phrase accordée. */
  count: string;
  title: string;
  text: string;
  accessibilityLabel: string;
  ctaLabel: string;
  onCta: () => void;
}

/** Places des médaillons autour du tien (W-A7p), en points depuis le haut gauche du bloc (top 130). */
const SPOTS = [
  { left: 52, top: 40 },
  { left: 262, top: 20 },
  { left: 222, top: 150 },
  { left: 84, top: 160 },
] as const;

/**
 * La preuve (W-A7p) : ton minimoa entouré des minimoas de vraies personnes compatibles (l'espèce seulement), leur
 * nombre réel en grand, « personnes veulent la même vie que toi », « Voir qui ».
 */
export function ProofTemplate({ segments, me, others, count, title, text, accessibilityLabel, ctaLabel, onCta }: ProofTemplateProps) {
  return (
    <Canvas>
      <Glow color={kit.or} size={620} top={60} opacity={0.3} />
      <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} />
      <At top={130} left={0} right={0}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 250, width: 390, alignSelf: 'center' }}>
          {others.slice(0, SPOTS.length).map((s, i) => (
            <View key={i} style={{ position: 'absolute', left: SPOTS[i]!.left, top: SPOTS[i]!.top }}>
              <PopIn delay={180 + i * 120}>
                <Medallion species={s} size={76} ring={speciesRing[s]} border={3} />
              </PopIn>
            </View>
          ))}
          <View style={{ position: 'absolute', left: 135, top: 60 }}>
            <Medallion species={me} size={120} ring={speciesRing[me]} border={4} />
          </View>
        </View>
      </At>
      <At top={424} left={24} right={24} gap={12}>
        <View accessible accessibilityRole="header" accessibilityLabel={accessibilityLabel} style={{ gap: 12 }}>
          <Typo size={96} weight="display" color={kit.jaune} center leading={0.85}>
            {count}
          </Typo>
          <Typo size={30} weight="display" upper center leading={0.98}>
            {title}
          </Typo>
        </View>
        <Typo size={16} leading={1.45} color={kit.texte2} center>
          {text}
        </Typo>
      </At>
      <BottomBar>
        <CtaButton label={ctaLabel} onPress={onCta} />
      </BottomBar>
    </Canvas>
  );
}
