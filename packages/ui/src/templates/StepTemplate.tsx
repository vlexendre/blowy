import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { At } from '../atoms/At';
import { Typo } from '../atoms/Typo';
import { titleText } from '../lib/canvas';
import { BackDisc, CtaButton, Segments } from '../molecules/NightKit';
import type { TitleContent } from '../types';
import { Canvas } from './Canvas';

export interface StepTemplateProps {
  onBack?: () => void;
  backLabel: string;
  /** Barre d'avancement en segments (sur 5) ; absente : pas de barre. */
  segments?: { done: number; total: number; label?: string };
  title: TitleContent;
  /** Sous le titre (15, lavande). */
  text?: string;
  /** Haut du contenu (maquette : 226 pour « Et toi ? », 236 pour la grille). */
  bodyTop: number;
  children?: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  /** Une ligne sous le bouton (erreur, aide). */
  footnote?: ReactNode;
}

/**
 * Étape d'inscription des maquettes W-A2 et W-A5 : retour, barre en segments, titre de 34 pt à 120, une phrase, le
 * contenu, le bouton jaune à 34 pt du bas.
 */
export function StepTemplate({ onBack, backLabel, segments, title, text, bodyTop, children, primaryLabel, onPrimary, primaryDisabled, primaryLoading, footnote }: StepTemplateProps) {
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: kit.fond }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Canvas>
        {onBack ? <BackDisc onPress={onBack} accessibilityLabel={backLabel} /> : null}
        {segments ? <Segments total={segments.total} done={segments.done} accessibilityLabel={segments.label} /> : null}
        <At top={120} left={20} right={20}>
          <Typo size={34} weight="display" upper accessibilityRole="header">
            {titleText(title)}
          </Typo>
          {text ? (
            <Typo size={15} color={kit.texte2} style={{ marginTop: 8 }}>
              {text}
            </Typo>
          ) : null}
        </At>
        <At top={bodyTop} left={16} right={16}>
          {children}
        </At>
        <At bottom={34} left={16} right={16} gap={10}>
          {footnote}
          <CtaButton label={primaryLabel} onPress={onPrimary} disabled={primaryDisabled} loading={primaryLoading} />
        </At>
      </Canvas>
    </KeyboardAvoidingView>
  );
}
