import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';

import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { BackDisc, BottomBar } from '../molecules/NightKit';
import { Appear } from '../motion/Appear';
import { Canvas } from './Canvas';

export interface PromiseTemplateProps {
  onBack?: () => void;
  backLabel?: string;
  /** Halo : couleur, diamètre, haut, opacité (maquette). */
  glow?: { color: string; size: number; top: number; opacity: number } | null;
  /** Le héros (minimoa, objet de verre, duo) et son haut dans la maquette. */
  hero: ReactNode;
  heroTop: number;
  /** Petite ligne au-dessus du titre (« 7 jours d’affilée »). */
  kicker?: string;
  title: string;
  /** Corps du titre (34 ; 40 pour « Ton bonjour est parti », « Une casquette pour Nino »). */
  titleSize?: number;
  titleLeading?: number;
  text?: string;
  textTop: number;
  /** Petite ligne sous la phrase (W-B9 : « Gratuit jusqu’au … »). */
  note?: string | null;
  /** Espace entre le titre et la phrase (12 ; 10 pour l'objet gagné). */
  gap?: number;
  /** Les boutons du bas. */
  actions: ReactNode;
  /** Bas des boutons (34). */
  actionsBottom?: number;
  /** Boutons côte à côte. */
  actionsRow?: boolean;
  /** Sous les boutons, dans le flux (aide, lien vers le détail). */
  below?: ReactNode;
  /** La phrase ouvre un détail (W-D6 : ce qui est effacé et gardé). */
  onTextPress?: () => void;
  textHint?: string;
}

/**
 * Écran de promesse des maquettes (W-A6, W-A7, W-B4, W-B9, W-C2, W-D6) : un halo, le héros, le titre en capitales centré,
 * une phrase lavande, les boutons du bas.
 */
export function PromiseTemplate({ onBack, backLabel, glow, hero, heroTop, kicker, title, titleSize = 34, titleLeading, text, textTop, note, gap = 12, actions, actionsBottom = 34, actionsRow, below, onTextPress, textHint }: PromiseTemplateProps) {
  return (
    <Canvas>
      {glow ? <Glow color={glow.color} size={glow.size} top={glow.top} opacity={glow.opacity} /> : null}
      {onBack && backLabel ? <BackDisc onPress={onBack} accessibilityLabel={backLabel} /> : null}
      <At top={heroTop} center>
        {hero}
      </At>
      <At top={textTop} left={24} right={24}>
        <Appear delay={120} distance={10} style={{ gap }}>
          {kicker ? (
            <Typo size={13} weight={600} color={kit.texte2} center>
              {kicker}
            </Typo>
          ) : null}
          <Typo size={titleSize} weight="display" upper center leading={titleLeading ?? (titleSize >= 40 ? 0.98 : 1)} accessibilityRole="header">
            {title}
          </Typo>
          {text && onTextPress ? (
            <Pressable onPress={onTextPress} scaleTo={1} dimTo={0.7} accessibilityRole="button" accessibilityHint={textHint}>
              <Typo size={16} leading={1.45} color={kit.texte2} center>
                {text}
              </Typo>
            </Pressable>
          ) : text ? (
            <Typo size={16} leading={kicker ? 1.25 : 1.45} color={kit.texte2} center>
              {text}
            </Typo>
          ) : null}
          {note ? (
            <Typo size={13} leading={1.4} color={kit.texte2} center>
              {note}
            </Typo>
          ) : null}
        </Appear>
      </At>
      <BottomBar bottom={actionsBottom} row={actionsRow}>
        {actions}
        {below}
      </BottomBar>
    </Canvas>
  );
}
