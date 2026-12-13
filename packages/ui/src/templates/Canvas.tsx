import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { CanvasShiftProvider, useCanvasTop } from '../lib/canvas';

export interface CanvasProps {
  /**
   * Écran fixe : les blocs posés aux coordonnées de la maquette (`At`, `Glow`, `BackDisc`…). Écran qui défile
   * (`scroll`) : le contenu en colonne, à partir de `flowTop`.
   */
  children?: ReactNode;
  /** Le contenu défile (listes) ; `head` reste posé en haut et défile avec lui. */
  scroll?: boolean;
  /** Blocs posés en haut d'un écran qui défile (halo, en-tête, retour). */
  head?: ReactNode;
  /** Haut de la colonne (coordonnées de la maquette). */
  flowTop?: number;
  /** Espace entre les blocs de la colonne (défaut 12). */
  gap?: number;
  /** Marge du bas de la colonne (au-dessus de la barre d'onglets ou du bouton fixe ; défaut 120). */
  flowBottom?: number;
  /** Posé par-dessus, hors défilement (bouton du bas, barre de saisie). */
  fixed?: ReactNode;
  /** Hauteur réservée en bas, hors défilement (boutons fixes) : le contenu qui défile s'arrête au-dessus, jamais dessous. */
  reserveBottom?: number;
  /** Couleur du fond (défaut : la nuit ; le plan de la carte a le sien). */
  background?: string;
}

function Flow({ top, gap, bottom, head, children, reserve = 0 }: { top: number; gap: number; bottom: number; head?: ReactNode; children?: ReactNode; reserve?: number }) {
  const { height } = useWindowDimensions();
  const t = useCanvasTop(top);
  return (
    <ScrollView style={{ flex: 1, marginBottom: reserve }} contentContainerStyle={{ minHeight: height - reserve, paddingTop: t, paddingBottom: bottom }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {head}
      <View style={{ marginHorizontal: 16, gap }}>{children}</View>
    </ScrollView>
  );
}

/**
 * Gabarit des écrans rendus à l'identique d'une maquette W-* (390 × 844) : le fond de nuit, les blocs aux
 * coordonnées de la maquette (décalés de la seule marge du téléphone en plus), ou une colonne qui défile.
 */
export function Canvas({ children, scroll, head, flowTop = 132, gap = 12, flowBottom = 120, fixed, reserveBottom, background = kit.fond }: CanvasProps) {
  return (
    <CanvasShiftProvider>
      <View style={{ flex: 1, backgroundColor: background, overflow: 'hidden' }}>
        {scroll ? (
          <Flow top={flowTop} gap={gap} bottom={flowBottom} head={head} reserve={reserveBottom}>
            {children}
          </Flow>
        ) : (
          children
        )}
        {fixed}
      </View>
    </CanvasShiftProvider>
  );
}
