/**
 * Plans dont la confirmation a déjà été montrée (V7-Confirme : « le flou tombe » ne se joue qu'une fois par plan).
 * Gardé sur l'appareil ; au plus 50 plans (les plus récents).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface SeenState {
  confirmed: string[];
  markConfirmed: (planId: string) => void;
}

export const usePlanSeen = create<SeenState>()(
  persist(
    (set) => ({
      confirmed: [],
      markConfirmed: (planId) => set((s) => (s.confirmed.includes(planId) ? s : { confirmed: [planId, ...s.confirmed].slice(0, 50) })),
    }),
    { name: 'blowy.plans.seen', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);
