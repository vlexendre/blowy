/**
 * Tes réponses et ce que ton minimoa sait de toi : les cinq questions de l'inscription (« Modifier » dans Moi) et
 * « Ce que Nino sait de toi ». Toute donnée vient de l'API (`api.plans.tastes`, `api.seance.known`).
 */
import type { MeKnown, Tastes, TastesBody } from '@blowy/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { keys, useApi } from '@/core';

/** Clés gardées telles quelles : le cache enregistré sur l'appareil les reconnaît. */
export const tasteKeys = {
  tastes: ['plans', 'tastes'] as const,
  known: ['plans', 'known'] as const,
};

/** Moi › « Ce que Nino sait de toi » (goûts, soins). */
export function useKnown(enabled = true) {
  const api = useApi();
  return useQuery<MeKnown>({ queryKey: tasteKeys.known, queryFn: api.seance.known, enabled, staleTime: 60_000 });
}

/** « Repartir de zéro » : réponses et habitudes effacées (les liens restent). Jamais optimiste. */
export function useForgetKnown() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.seance.forget,
    onSuccess: (known) => {
      qc.setQueryData(tasteKeys.known, known);
      void qc.invalidateQueries({ queryKey: tasteKeys.tastes });
      void qc.invalidateQueries({ queryKey: keys.me });
    },
  });
}

/** Changer ses réponses (Moi › « Modifier », la question de Nino). */
export function useAnswerTastes() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TastesBody) => api.plans.answerTastes(body),
    onSuccess: (tastes: Tastes) => {
      qc.setQueryData(tasteKeys.tastes, tastes);
      void qc.invalidateQueries({ queryKey: tasteKeys.known });
    },
  });
}

/** Les cinq questions de l'inscription (tes réponses). */
export function useTastes(enabled = true) {
  const api = useApi();
  return useQuery({ queryKey: tasteKeys.tastes, queryFn: api.plans.tastes, enabled, staleTime: 5 * 60_000 });
}
