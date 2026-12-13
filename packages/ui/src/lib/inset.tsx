import { createContext, useContext } from 'react';

/**
 * Rayon intérieur d'une carte (arrondis concentriques) : `inner(rayon de la carte, marge)`, `null` hors carte. Depuis
 * « la nuit qui brille », les boutons restent des pilules et ne le lisent plus.
 */
export const InsetRadius = createContext<number | null>(null);

export const useInsetRadius = (): number | null => useContext(InsetRadius);
