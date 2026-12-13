import { createContext, type ReactNode, useContext, useMemo } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/** Ce que partagent tous les éléments d'un film : l'horloge unique (ms) et la taille de la scène (pt). */
export interface FilmFrame {
  clock: SharedValue<number>;
  width: number;
  height: number;
}

const FilmContext = createContext<FilmFrame | null>(null);

export function FilmProvider({ clock, width, height, children }: FilmFrame & { children: ReactNode }) {
  const value = useMemo(() => ({ clock, width, height }), [clock, width, height]);
  return <FilmContext.Provider value={value}>{children}</FilmContext.Provider>;
}

/** L'horloge et la scène du film en cours (`FilmTemplate`). */
export function useFilm(): FilmFrame {
  const frame = useContext(FilmContext);
  // Hors d'un `FilmTemplate` : erreur de développement (aucun texte vu par les gens).
  if (!frame) throw new Error('useFilm');
  return frame;
}
