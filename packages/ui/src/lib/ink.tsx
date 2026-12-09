import { createContext, type ReactNode, useContext, useMemo } from 'react';

import { alpha, color, opacity } from '../theme';

interface InkSet {
  ink: string;
  mute: string;
  /** Pointillés et anneaux (places libres) ; absent : `extra.trait`. */
  trait?: string;
}

/**
 * Couleur d'encre courante : un `Panel` sur fond clair la passe en sombre,
 * et `Text` / `Title` / glyphes la suivent sans qu'on la répète.
 * `mute` = texte secondaire : lavande sur la nuit, encre à 70 % sur un panneau coloré.
 */
const InkContext = createContext<InkSet>({
  // Défaut vivant : l'encre et le texte secondaire du mode courant.
  get ink() {
    return color.white;
  },
  get mute() {
    return color.mute;
  },
});

export function InkProvider({ value, mute, trait, children }: { value: string; mute?: string; trait?: string; children?: ReactNode }) {
  const set = useMemo(() => ({ ink: value, mute: mute ?? alpha(value, opacity.mute), trait }), [value, mute, trait]);
  return <InkContext.Provider value={set}>{children}</InkContext.Provider>;
}

export const useInk = (): string => useContext(InkContext).ink;
export const useMute = (): string => useContext(InkContext).mute;

export const useTrait = (): string | undefined => useContext(InkContext).trait;
