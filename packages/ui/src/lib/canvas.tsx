import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Les maquettes W-* sont dessinées sur un iPhone de 390 × 844 (marge du haut 47, du bas 34). Un écran rendu à
 * l'identique (`Canvas`) place ses blocs aux coordonnées de la maquette, décalés seulement de ce que le téléphone a de
 * plus en haut ou en bas (encoche plus haute, Dynamic Island).
 */
export const DESIGN_TOP_INSET = 47;
export const DESIGN_BOTTOM_INSET = 34;

interface Shift {
  top: number;
  bottom: number;
}

const CanvasShift = createContext<Shift | null>(null);

/**
 * Cadre d'un écran W-* posé dans un tiroir du bas (`SheetTemplate bare`) plutôt qu'en plein écran : le haut du tiroir
 * est déjà sous la barre d'état, donc les blocs remontent de la marge de la maquette (`top` : décalage du haut, à la
 * place de celui de l'encoche) ; `height` : la hauteur du tiroir, pour la colonne qui défile et les boutons du bas.
 */
interface Frame {
  top: number;
  height: number;
}
const CanvasFrame = createContext<Frame | null>(null);

export function CanvasFrameProvider({ top, height, children }: { top: number; height: number; children?: ReactNode }) {
  const value = useMemo(() => ({ top, height }), [top, height]);
  return <CanvasFrame.Provider value={value}>{children}</CanvasFrame.Provider>;
}

/** Hauteur où l'écran W-* est posé : celle de la fenêtre, ou du tiroir qui le porte. */
export function useCanvasHeight(): number {
  const frame = useContext(CanvasFrame);
  const { height } = useWindowDimensions();
  return frame?.height ?? height;
}

export function CanvasShiftProvider({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const frame = useContext(CanvasFrame);
  const frameTop = frame?.top;
  const value = useMemo(
    () => ({ top: frameTop ?? Math.max(0, insets.top - DESIGN_TOP_INSET), bottom: Math.max(0, insets.bottom - DESIGN_BOTTOM_INSET) }),
    [frameTop, insets.top, insets.bottom],
  );
  return <CanvasShift.Provider value={value}>{children}</CanvasShift.Provider>;
}

function useShift(): Shift {
  const ctx = useContext(CanvasShift);
  const frame = useContext(CanvasFrame);
  const insets = useSafeAreaInsets();
  return ctx ?? { top: frame?.top ?? Math.max(0, insets.top - DESIGN_TOP_INSET), bottom: Math.max(0, insets.bottom - DESIGN_BOTTOM_INSET) };
}

/** Haut d'un bloc de la maquette, sur ce téléphone. */
export function useCanvasTop(top: number): number {
  return top + useShift().top;
}

/** Bas d'un bloc de la maquette, sur ce téléphone. */
export function useCanvasBottom(bottom: number): number {
  return bottom + useShift().bottom;
}

/** Le texte d'un titre en segments (`[{ text }]`), d'un seul tenant (les retours forcés des anciennes maquettes deviennent des espaces). */
export function titleText(t: string | readonly { text: string }[]): string {
  return (typeof t === 'string' ? t : t.map((s) => s.text).join('')).replace(/\s*\n\s*/g, ' ');
}
