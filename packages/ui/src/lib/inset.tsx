import { createContext, useContext } from 'react';

/**
 * Rayon d'un bouton posé dans une carte (§9.15, arrondis concentriques) : `inner(rayon de la carte, marge)`. Hors
 * carte : `null`, le bouton garde son rayon de 14.
 */
export const InsetRadius = createContext<number | null>(null);

export const useInsetRadius = (): number | null => useContext(InsetRadius);
