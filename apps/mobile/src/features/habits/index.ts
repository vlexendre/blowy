/**
 * Les habitudes (spéc. §6 et §25) : le catalogue, celles qu'on tient (2, ou 6 avec Minimoa+), le rythme, et « C’est
 * fait » (sans photo ni IA). Toute donnée vient de l'API (`api.rituals`).
 */
import type { HabitDoneResult, Habits } from '@blowy/contract';
import { itemById } from '@blowy/domain';
import type { VerreName } from '@blowy/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { keys, optimistic, patch, rollback, useApi } from '@/core';
import { useUnlocks } from '@/features/pet';

export const habitKeys = {
  habits: ['rituals', 'habits'] as const,
  catalogue: ['rituals', 'catalogue'] as const,
  vision: ['vision', 'mine'] as const,
};

/** Objets gagnés par une habitude tenue : fêtés par `UnlockCelebration`. */
function celebrateItems(ids: readonly string[]): void {
  const won = ids.filter((id) => itemById(id)?.unlock.kind !== 'start');
  if (won.length > 0) useUnlocks.getState().push(won);
}

/** Ta vision, pour l'instant (cinq axes, confiance, formulations). */
export function useVision() {
  const api = useApi();
  return useQuery({ queryKey: habitKeys.vision, queryFn: api.vision.mine, staleTime: 5 * 60_000 });
}

export function useHabits() {
  const api = useApi();
  return useQuery({ queryKey: habitKeys.habits, queryFn: api.rituals.habits });
}

export function useHabitCatalogue() {
  const api = useApi();
  return useQuery({ queryKey: habitKeys.catalogue, queryFn: api.rituals.habitCatalogue, staleTime: 10 * 60_000 });
}

function useHabitsMutation<V>(run: (v: V) => Promise<Habits>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (habits) => {
      qc.setQueryData(habitKeys.habits, habits);
      void qc.invalidateQueries({ queryKey: habitKeys.catalogue });
    },
  });
}

export function useAddHabit() {
  const api = useApi();
  return useHabitsMutation((body: Parameters<typeof api.rituals.addHabit>[0]) => api.rituals.addHabit(body));
}

/** Rythme ou heure de la preuve : la pastille change à l'appui ; refusé, elle revient. */
export function useUpdateHabit() {
  const api = useApi();
  const qc = useQueryClient();
  type Vars = { ref: string } & Parameters<typeof api.rituals.updateHabit>[1];
  return useMutation({
    mutationFn: ({ ref, ...body }: Vars) => api.rituals.updateHabit(ref, body),
    onMutate: ({ ref, rhythm, proofHour }: Vars) =>
      optimistic(qc, [
        patch<Habits>(habitKeys.habits, (h) => ({
          ...h,
          habits: h.habits.map((x) => (x.ref === ref ? { ...x, rhythm: rhythm ?? x.rhythm, proofHour: proofHour ?? x.proofHour } : x)),
        })),
      ]),
    onError: (_e, _v, snap) => rollback(qc, snap),
    onSuccess: (habits) => {
      qc.setQueryData(habitKeys.habits, habits);
      void qc.invalidateQueries({ queryKey: habitKeys.catalogue });
    },
  });
}

export function useRemoveHabit() {
  const api = useApi();
  return useHabitsMutation((ref: string) => api.rituals.removeHabit(ref));
}

/** Range l'habitude rendue par l'API et fête ce qui doit l'être. */
function useApplyHabit() {
  const qc = useQueryClient();
  return (r: { habit: Habits['habits'][number]; newItems: readonly string[] }) => {
    const before = qc.getQueryData<Habits>(habitKeys.habits);
    if (before) qc.setQueryData<Habits>(habitKeys.habits, { ...before, habits: before.habits.map((h) => (h.ref === r.habit.ref ? r.habit : h)) });
    celebrateItems(r.newItems);
    if (r.newItems.length > 0) void qc.invalidateQueries({ queryKey: keys.wardrobe });
    void qc.invalidateQueries({ queryKey: keys.pet });
  };
}

/**
 * « C’est fait » : l'habitude tenue aujourd'hui, sans photo ni IA (rien n'est envoyé à un prestataire d'IA). La preuve
 * en photo n'est pas dans cette version de l'app.
 */
export function useMarkHabitDone() {
  const api = useApi();
  const apply = useApplyHabit();
  return useMutation({
    mutationFn: (ref: string): Promise<HabitDoneResult> => api.rituals.habitDone(ref),
    onSuccess: (r) => apply(r),
  });
}

/** L'objet de verre de chaque habitude (W-B6 : sport = balle, dormir = lune) ; pas d'emoji à l'écran. */
export const HABIT_VERRE: Record<string, VerreName> = {
  marcher: 'repere',
  sport: 'balle',
  voir_un_ami: 'main',
  appeler_un_proche: 'bulle',
  cuisiner: 'bol',
  lire: 'etoile',
  creer: 'etoile',
  apprendre: 'trophee',
  se_coucher_tot: 'lune',
  planifier: 'flamme',
  decouvrir: 'repere',
  plantes: 'coeur',
};
export const habitVerre = (habitId: string): VerreName => HABIT_VERRE[habitId] ?? 'etoile';
