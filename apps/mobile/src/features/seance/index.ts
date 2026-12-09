/**
 * La séance du jour commune (docs/adr/0001-plans.md, C2) : `GET /v1/seance`, `POST /v1/seance/reponses`. Les mêmes 5
 * questions pour tout le monde ; une question peut être passée (« je passe » ne compte pour rien). La fin de séance
 * tend un plan pour ce soir (`tonight`), dit « Ce soir, tu sors » (`mine`), ou « Rien ce soir, pour l'instant ».
 */
import type { DailySeance, SeanceAnswersBody, SeanceResult } from '@blowy/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { optimistic, patch, rollback, useApi } from '@/core';

export * from './logic';

export const seanceKey = ['seance'] as const;

export function useDailySeance(enabled = true) {
  const api = useApi();
  return useQuery({ queryKey: seanceKey, queryFn: api.seance.get, enabled, staleTime: 30_000, retry: 1 });
}

/** Résultats des séances de cette session de l'app, par jour (la fin de séance les lit ; rien n'est gardé sur le téléphone). */
export const useSeanceResults = create<{ results: Record<string, SeanceResult>; put: (r: SeanceResult) => void; drop: (userId: string) => void }>((set) => ({
  results: {},
  put: (r) => set((s) => ({ results: { ...s.results, [r.day]: r } })),
  // Personne bloquée : elle sort de toutes les fins de séance gardées.
  drop: (userId) =>
    set((s) => ({
      results: Object.fromEntries(Object.entries(s.results).map(([d, r]) => [d, { ...r, people: r.people?.filter((p) => p.suggestion.user.id !== userId) }])),
    })),
}));

/**
 * « Pas cette fois » en attente d'envoi : la carte est masquée tout de suite et le reste tant que
 * `POST /v1/encounters/skip` n'a pas réussi (réessai au retour sur l'accueil) ; ensuite l'API ne la rend plus.
 */
export const useSetAside = create<{ day: string | null; ids: string[]; hide: (day: string, userId: string) => void; unhide: (userId: string) => void }>()(
  persist(
    (set) => ({
      day: null,
      ids: [],
      hide: (day, userId) => set((s) => (s.day === day ? { ids: [...new Set([...s.ids, userId])] } : { day, ids: [userId] })),
      unhide: (userId) => set((s) => ({ ids: s.ids.filter((id) => id !== userId) })),
    }),
    { name: 'blowy.seance.setAside', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ day, ids }) => ({ day, ids }) },
  ),
);

/** Les personnes du jour à montrer : sans celles mises de côté aujourd'hui, ni les personnes bloquées. */
export function visiblePeople<T extends { suggestion: { user: { id: string } } }>(people: readonly T[] | undefined, day: string | undefined, setAside: { day: string | null; ids: readonly string[] }, blocked: ReadonlySet<string>): T[] {
  return (people ?? []).filter((p) => !blocked.has(p.suggestion.user.id) && !(day && setAside.day === day && setAside.ids.includes(p.suggestion.user.id)));
}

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

/** « Pas cette fois » : masquée tout de suite, envoyée à l'API, puis la séance du jour est relue. */
export function useSkipPerson() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api.encounters.skip(userId),
    onSuccess: (_r, userId) => {
      useSetAside.getState().unhide(userId);
      void qc.invalidateQueries({ queryKey: seanceKey });
      void qc.invalidateQueries({ queryKey: ['encounters'] });
    },
  });
}

/** Réessaie les « Pas cette fois » restés en attente (envoi qui avait échoué). */
export function useRetrySkips() {
  const skip = useSkipPerson();
  const pending = useSetAside((s) => s.ids.join(','));
  useEffect(() => {
    if (pending) for (const id of pending.split(',')) skip.mutate(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);
}
