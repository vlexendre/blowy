import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { useWindowDimensions, View } from 'react-native';

import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { PetImage } from '../atoms/PetImage';
import { Typo } from '../atoms/Typo';
import { useCanvasTop } from '../lib/canvas';
import { BackDisc, BottomBar, CtaButton, Segments, speciesRing } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { Canvas } from './Canvas';

export interface SearchingTemplateProps {
  onBack?: () => void;
  backLabel?: string;
  segments: { done: number; total: number; label?: string };
  species: Species;
  petLabel: string;
  title: string;
  text: string;
  primary: { label: string; onPress: () => void };
  secondary?: { label: string; onPress: () => void } | null;
  /** Une ligne vraie de plus sous la phrase (« 3 minimoas compatibles entre 10 et 20 km ») et son bouton. */
  further?: { line: string; label: string; onPress: () => void } | null;
}

/** Les trois cercles pointillés qui s'éloignent du minimoa (centre à 270). */
const RINGS = [
  { size: 230, color: kit.anneaux[0] },
  { size: 330, color: kit.anneaux[1] },
  { size: 430, color: kit.anneaux[2] },
] as const;

/**
 * « Nino part chercher » (W-A8b) : personne d'assez proche pour l'instant. Le minimoa qui regarde autour de lui au
 * centre de trois cercles pointillés, le titre, la phrase, « Continuer » et « Inviter quelqu’un ».
 */
export function SearchingTemplate({ onBack, backLabel, segments, species, petLabel, title, text, primary, secondary, further }: SearchingTemplateProps) {
  const { width } = useWindowDimensions();
  const cy = useCanvasTop(270);
  return (
    <Canvas>
      <Glow color={speciesRing[species]} size={460} top={60} opacity={0.3} />
      {RINGS.map((r) => (
        <View
          key={r.size}
          pointerEvents="none"
          style={{ position: 'absolute', left: width / 2 - r.size / 2, top: cy - r.size / 2, width: r.size, height: r.size, borderRadius: r.size / 2, borderWidth: 2, borderStyle: 'dashed', borderColor: r.color }}
        />
      ))}
      {onBack && backLabel ? <BackDisc onPress={onBack} accessibilityLabel={backLabel} /> : null}
      <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} />
      <At top={146} center>
        <PetImage species={species} mood="surpris" size={227} animation="bob" accessibilityLabel={petLabel} />
      </At>
      <At top={500} left={24} right={24}>
        <Appear delay={120} distance={10} style={{ gap: 12 }}>
          <Typo size={36} weight="display" upper center leading={0.98} accessibilityRole="header">
            {title}
          </Typo>
          <Typo size={16} leading={1.45} color={kit.texte2} center>
            {text}
          </Typo>
          {further ? (
            <Typo size={15} weight={700} color={kit.jaune} center>
              {further.line}
            </Typo>
          ) : null}
        </Appear>
      </At>
      <BottomBar>
        <CtaButton label={primary.label} onPress={primary.onPress} />
        {further ? <CtaButton label={further.label} tone="outline" height={48} weight={600} onPress={further.onPress} /> : null}
        {secondary ? <CtaButton label={secondary.label} tone={further ? 'text' : 'outline'} height={48} weight={600} onPress={secondary.onPress} /> : null}
      </BottomBar>
    </Canvas>
  );
}
