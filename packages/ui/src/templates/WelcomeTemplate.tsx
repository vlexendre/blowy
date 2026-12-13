import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { CtaButton } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { titleText } from '../lib/canvas';
import type { PetLook, TitleContent } from '../types';
import { Canvas } from './Canvas';

export interface WelcomeTemplateProps {
  title: TitleContent;
  /** Sous le titre, centré (« Élève ton minimoa. Il apprend… »). */
  subtitle?: string;
  /** Le héros au centre, puis ses deux voisins (gauche, droite). */
  pets: readonly [PetLook, PetLook, PetLook];
  primaryLabel: string;
  onPrimary: () => void;
  /** Reconnexion (« J’ai déjà un compte ») : seul ajout à la maquette, un lien texte sous la mention d'âge. */
  secondaryLabel: string;
  onSecondary: () => void;
  /** Ligne sous le bouton (« Réservé aux adultes. 18 ans et plus. »). */
  note?: string;
}

/**
 * Bienvenue (W-A1), au point près : halo lime de 620 pt, Suzie, Nino et Pia (120, 210, 120 de large) posés à 150 pt,
 * le titre de 46 pt à 456, la promesse, « Commencer » à 40 pt du bas et la mention d'âge.
 */
export function WelcomeTemplate({ title, subtitle, pets, primaryLabel, onPrimary, secondaryLabel, onSecondary, note }: WelcomeTemplateProps) {
  const [hero, left, right] = pets;
  return (
    <Canvas>
      <Glow color={kit.lime} size={620} top={150} opacity={0.36} />
      <At top={150} center row>
        <View accessible accessibilityRole="image" accessibilityLabel={`${left.name}, ${hero.name}, ${right.name}`} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ marginRight: -26 }}>
            <Figure species={left.species} w={120} h={158} rotate={-6} opacity={0.9} />
          </View>
          <View style={{ zIndex: 1 }}>
            <Figure species={hero.species} w={210} h={270} animated />
          </View>
          <View style={{ marginLeft: -26 }}>
            <Figure species={right.species} w={120} h={140} rotate={6} opacity={0.9} />
          </View>
        </View>
      </At>
      <At top={456} left={24} right={24} gap={14}>
        <Appear delay={150} distance={12} style={{ gap: 14 }}>
          <Typo size={46} weight="display" upper center leading={0.95} accessibilityRole="header">
            {titleText(title)}
          </Typo>
          {subtitle ? (
            <Typo size={16} leading={1.45} color={kit.texte2} center>
              {subtitle}
            </Typo>
          ) : null}
        </Appear>
      </At>
      <At bottom={40} left={16} right={16}>
        <CtaButton label={primaryLabel} onPress={onPrimary} />
        {note ? (
          <Typo size={13} color={kit.texte2} center style={{ marginTop: 10 }}>
            {note}
          </Typo>
        ) : null}
      </At>
      <At bottom={4} left={16} right={16} style={{ alignItems: 'center' }}>
        <Pressable onPress={onSecondary} accessibilityRole="link" accessibilityLabel={secondaryLabel} hitSlop={{ top: 6, bottom: 6 }} style={{ minHeight: 30, minWidth: 160, justifyContent: 'center' }}>
          <Typo size={13} weight={600} color={kit.blanc} center>
            {secondaryLabel}
          </Typo>
        </Pressable>
      </At>
    </Canvas>
  );
}
