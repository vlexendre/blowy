import { create } from 'zustand';

/**
 * W-Soin : pendant qu'on s'occupe du minimoa, l'accueil n'a ni barre d'onglets ni contenu sous les tuiles. L'accueil
 * lève ce drapeau, la barre d'onglets (`app/(tabs)/_layout.tsx`) se retire tant qu'il est levé.
 */
export const useCareMode = create<{ on: boolean; set: (on: boolean) => void }>((set) => ({ on: false, set: (on) => set({ on }) }));
