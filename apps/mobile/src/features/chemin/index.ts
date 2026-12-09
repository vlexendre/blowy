/**
 * Ce qui reste du chemin dans l'app (la séance du jour est commune : `features/seance`) : la carte (série, pour Moi et
 * la feuille de série) et le profil (« Ce que Nino sait de toi »), en attendant `GET /v1/me/known` (Moi V7).
 */
import { useQuery } from '@tanstack/react-query';

import { keys, useApi } from '@/core';

export * from './logic';

/** La carte : unités, étapes, état du jour, série, « il te connaît ». */
export function useCheminMap() {
  const api = useApi();
  return useQuery({ queryKey: keys.chemin, queryFn: api.chemin.map, staleTime: 30_000, retry: 1 });
}

/** Ce que Nino sait de toi (type, jauges, réponses ; détail avec Minimoa+). */
export function useProfil() {
  const api = useApi();
  return useQuery({ queryKey: keys.profil, queryFn: api.chemin.profil, staleTime: 60_000, retry: 1 });
}
