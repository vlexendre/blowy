/**
 * La séance du jour commune (docs/adr/0001-plans.md, C2) : `GET /v1/seance`, `POST /v1/seance/reponses`. Les mêmes 5
 * questions pour tout le monde ; une question peut être passée (« je passe » ne compte pour rien). La fin de séance
 * tend un plan pour ce soir (`tonight`), dit « Ce soir, tu sors » (`mine`), ou « Rien ce soir, pour l'instant ».
 */
import type { DailySeance, SeanceAnswersBody, SeanceResult } from '@blowy/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';

import { optimistic, patch, rollback, useApi } from '@/core';

export * from './logic';

export const seanceKey = ['seance'] as const;

export function useDailySeance(enabled = true) {
  const api = useApi();
  return useQuery({ queryKey: seanceKey, queryFn: api.seance.get, enabled, staleTime: 30_000, retry: 1 });
}

/** Résultats des séances de cette session de l'app, par jour (la fin de séance les lit ; rien n'est gardé sur le téléphone). */
export const useSeanceResults = create<{ results: Record<string, SeanceResult>; put: (r: SeanceResult) => void }>((set) => ({
  results: {},
  put: (r) => set((s) => ({ results: { ...s.results, [r.day]: r } })),
}));

/** Envoyer les réponses du jour. Optimiste : l'accueil passe tout de suite à « Séance faite ». Idempotent côté serveur. */
export function useAnswerDaily() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SeanceAnswersBody) => api.seance.answer(body),
    onMutate: () => optimistic(qc, [patch<DailySeance>(seanceKey, (s) => ({ ...s, state: 'done' }))]),
    onSuccess: (r) => useSeanceResults.getState().put(r),
    onError: (_e, _v, snap) => rollback(qc, snap),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: seanceKey });
      void qc.invalidateQueries({ queryKey: ['plans'] });
    },
  });
}
