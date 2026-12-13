import type { ReactNode } from 'react';

import { At } from '../atoms/At';
import { Typo } from '../atoms/Typo';
import { BackDisc, NightHeader, PushedTitle } from '../molecules/NightKit';
import { Canvas } from './Canvas';
import { kit } from '@blowy/tokens';

export interface ListTemplateProps {
  /** Petite ligne au-dessus du titre (onglets). */
  kicker?: string;
  title: string;
  /** À droite du titre (pastille, action discrète). */
  right?: ReactNode;
  /** Écran poussé (W-D*) : bouton rond de retour, titre de 28 pt à côté. */
  onBack?: () => void;
  backLabel?: string;
  /** Sous le titre d'un écran poussé (W-D5 : « Malik ne saura pas que c’est toi… »), à 118. */
  intro?: string;
  /** Haut de la colonne (132 pour un onglet, 118 pour un écran poussé). */
  flowTop?: number;
  gap?: number;
  /** Sous la colonne : 120 au-dessus de la barre d'onglets ; 110 au-dessus d'un bouton fixe. */
  flowBottom?: number;
  /** Posé en bas, hors défilement (boutons). */
  fixed?: ReactNode;
  /** Halo, décor. */
  decor?: ReactNode;
  children?: ReactNode;
}

/**
 * Écran en colonne des maquettes : un onglet (W-B6 Habitudes, W-C4 Chats, W-C7 Groupes : titre à 62, colonne à 132)
 * ou un écran poussé (W-D1 à W-D5 : retour, titre de 28 pt, colonne à 118).
 */
export function ListTemplate({ kicker, title, right, onBack, backLabel, intro, flowTop, gap = 12, flowBottom, fixed, decor, children }: ListTemplateProps) {
  const pushed = !!onBack;
  const head = (
    <>
      {decor}
      {pushed ? (
        <>
          <BackDisc onPress={onBack} accessibilityLabel={backLabel ?? ''} />
          <PushedTitle title={title} />
          {intro ? (
            <At top={118} left={20} right={20}>
              <Typo size={15} leading={1.45} color={kit.texte2}>
                {intro}
              </Typo>
            </At>
          ) : null}
        </>
      ) : (
        <NightHeader kicker={kicker} title={title} right={right} />
      )}
    </>
  );
  return (
    <Canvas scroll head={head} flowTop={flowTop ?? (pushed ? 118 : 132)} gap={gap} flowBottom={flowBottom ?? (fixed ? 130 : 120)} fixed={fixed}>
      {children}
    </Canvas>
  );
}
