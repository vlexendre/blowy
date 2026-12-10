/**
 * Plans (docs/adr/0001-plans.md) : le Quartier, la fiche, poser, « J’en suis », le chat du plan, le lendemain. Toute
 * donnée vient de l'API (`api.plans`) ; le temps réel (`plan_messages`, `plan_seats`) ne fait que relire.
 */
import { ApiError } from '@blowy/api-client';
import type { MeKnown, MyPlans, PlaceProposalBody, PlanRecapResult, PlanSouvenirs, Tastes, TastesBody, PlanAfterBody, ReportBody, PlanDetail, PlanMessage, PlanMessages, PlansHome, PlansQuery, PosePlanBody } from '@blowy/contract';
import { type InfiniteData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { keys, useApi } from '@/core';

export * from './logic';
export * from './present';

export const planKeys = {
  all: ['plans'] as const,
  home: (q: PlansQuery) => ['plans', 'home', q.moment ?? 'tonight', q.cityId ?? q.city ?? 'mine'] as const,
  mine: ['plans', 'mine'] as const,
  detail: (id: string) => ['plans', 'detail', id] as const,
  messages: (id: string) => ['plans', 'messages', id] as const,
  after: (id: string) => ['plans', 'after', id] as const,
  places: (q: string) => ['plans', 'places', q] as const,
  tastes: ['plans', 'tastes'] as const,
  known: ['plans', 'known'] as const,
  souvenirs: ['plans', 'souvenirs'] as const,
  recap: ['plans', 'recap'] as const,
};

/** Moi › « Ce que Nino sait de toi » (goûts, soins). */
export function useKnown(enabled = true) {
  const api = useApi();
  return useQuery<MeKnown>({ queryKey: planKeys.known, queryFn: api.seance.known, enabled, staleTime: 60_000 });
}

/** « Repartir de zéro » : réponses et habitudes effacées (les liens restent). Jamais optimiste. */
export function useForgetKnown() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.seance.forget,
    onSuccess: (known) => {
      qc.setQueryData(planKeys.known, known);
      void qc.invalidateQueries({ queryKey: planKeys.tastes });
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
      qc.setQueryData(planKeys.tastes, tastes);
      void qc.invalidateQueries({ queryKey: planKeys.known });
    },
  });
}

/** Mes souvenirs de plans (V7-Souvenir). */
export function useSouvenirs(enabled = true) {
  const api = useApi();
  return useQuery<PlanSouvenirs>({ queryKey: planKeys.souvenirs, queryFn: api.plans.souvenirs, enabled, staleTime: 5 * 60_000 });
}

/** « Le mois du quartier » du mois dernier (null sous 20 plans : rien à montrer). */
export function useRecap(enabled = true) {
  const api = useApi();
  return useQuery<PlanRecapResult>({ queryKey: planKeys.recap, queryFn: () => api.plans.recap(), enabled, staleTime: 30 * 60_000 });
}

/** Le Quartier : zone, compteurs, plan mis en avant, liste, mes plans. */
export function usePlansHome(query: PlansQuery = {}, enabled = true) {
  const api = useApi();
  // `GET /v1/plans` est limité (60 par minute) : relu à l'arrivée sur l'écran (si plus vieux que 30 s), au retour de
  // l'app et au tirer-pour-rafraîchir ; jamais d'insistance sur `rate_limited` (pas de nouvel essai automatique).
  return useQuery({
    queryKey: planKeys.home(query),
    queryFn: () => api.plans.home(query),
    enabled,
    placeholderData: (prev) => prev,
    staleTime: 30_000,
    refetchOnReconnect: false,
    retry: (n, e) => !(e instanceof ApiError && e.code === 'rate_limited') && n < 2,
  });
}

/** « Plans en cours » (Chats, accueil). */
export function useMyPlans(enabled = true) {
  const api = useApi();
  return useQuery<MyPlans>({ queryKey: planKeys.mine, queryFn: api.plans.mine, enabled, staleTime: 20_000 });
}

/** La fiche d'un plan. */
export function usePlan(id: string | undefined) {
  const api = useApi();
  return useQuery<PlanDetail>({ queryKey: planKeys.detail(id ?? ''), queryFn: () => api.plans.get(id ?? ''), enabled: !!id });
}

/** Après un geste : la fiche rendue par l'API remplace celle du cache ; le Quartier et mes plans sont relus. */
function useAfterGesture() {
  const qc = useQueryClient();
  return useCallback(
    (plan: PlanDetail) => {
      qc.setQueryData(planKeys.detail(plan.id), plan);
      void qc.invalidateQueries({ queryKey: ['plans', 'home'] });
      void qc.invalidateQueries({ queryKey: planKeys.mine });
      void qc.invalidateQueries({ queryKey: keys.me });
    },
    [qc],
  );
}

/** « J’en suis » (idempotent). Pas d'écran optimiste : la place peut être refusée (pleine, limite, photo). */
export function useJoinPlan() {
  const api = useApi();
  const done = useAfterGesture();
  return useMutation({ mutationFn: (id: string) => api.plans.join(id), onSuccess: done });
}

/** « Me retirer » (idempotent). */
export function useLeavePlan() {
  const api = useApi();
  const done = useAfterGesture();
  return useMutation({ mutationFn: (id: string) => api.plans.leave(id), onSuccess: done });
}

/** « Annuler mon plan » (qui pose ; idempotent). */
export function useCancelPlan() {
  const api = useApi();
  const done = useAfterGesture();
  return useMutation({ mutationFn: (id: string) => api.plans.cancel(id), onSuccess: done });
}

/** Lieux de la liste (recherche par nom). */
export function usePlaces(q: string) {
  const api = useApi();
  const term = q.trim();
  return useQuery({ queryKey: planKeys.places(term), queryFn: () => api.plans.places(term ? { q: term } : {}), placeholderData: (prev) => prev, staleTime: 60_000 });
}

/** Poser un plan. */
export function usePosePlan() {
  const api = useApi();
  const done = useAfterGesture();
  return useMutation({ mutationFn: (body: PosePlanBody) => api.plans.pose(body), onSuccess: done });
}

/** Les cinq questions (goûts de sortie). */
export function useTastes(enabled = true) {
  const api = useApi();
  return useQuery({ queryKey: planKeys.tastes, queryFn: api.plans.tastes, enabled, staleTime: 5 * 60_000 });
}

// ── Chat du plan ─────────────────────────────────────────────────────────────
/** Messages du plus ancien au plus récent, toutes pages confondues. */
export function flattenPlanMessages(pages: readonly PlanMessages[] | undefined): PlanMessage[] {
  const out: PlanMessage[] = [];
  const seen = new Set<string>();
  for (const page of pages ?? []) {
    for (const m of page.messages) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      out.push(m);
    }
  }
  return out.reverse();
}

export function usePlanMessages(id: string) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: planKeys.messages(id),
    queryFn: ({ pageParam }) => api.plans.messages(id, pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextBefore,
    enabled: !!id,
  });
}

/** Envoi : le message apparaît tout de suite (clé d'idempotence), l'API confirme. */
export function useSendPlanMessage(id: string, me: { name: string | null; seatKey: string | null }) {
  const api = useApi();
  const qc = useQueryClient();
  const key = planKeys.messages(id);
  return useMutation({
    mutationFn: ({ body, clientId }: { body: string; clientId: string }) => api.plans.send(id, body, clientId),
    onMutate: async ({ body, clientId }) => {
      await qc.cancelQueries({ queryKey: key });
      const before = qc.getQueryData<InfiniteData<PlanMessages>>(key);
      const draft: PlanMessage = { id: clientId, author: 'me', authorName: me.name, seatKey: me.seatKey, kind: 'text', body, createdAt: new Date().toISOString(), clientId };
      if (before?.pages[0]) {
        const [first, ...rest] = before.pages;
        qc.setQueryData<InfiniteData<PlanMessages>>(key, { ...before, pages: [{ ...first, messages: [draft, ...first.messages] }, ...rest] });
      }
      return { before };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(key, ctx.before);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: key }),
  });
}

export function useMarkPlanRead(id: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.plans.read(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: planKeys.mine });
      void qc.invalidateQueries({ queryKey: planKeys.detail(id) });
    },
  });
}

// ── Le lendemain ─────────────────────────────────────────────────────────────
export function usePlanAfter(id: string | undefined) {
  const api = useApi();
  return useQuery({ queryKey: planKeys.after(id ?? ''), queryFn: () => api.plans.after(id ?? ''), enabled: !!id });
}

export function useAnswerAfter(id: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: PlanAfterBody) => api.plans.answerAfter(id, body),
    onSuccess: (after) => {
      qc.setQueryData(planKeys.after(id), after);
      void qc.invalidateQueries({ queryKey: keys.links });
    },
  });
}

/** Lecture rapide de la fiche dans le cache du Quartier (ouvrir la fiche sans attendre). */
export function usePlanFromHome() {
  const qc = useQueryClient();
  return useCallback(
    (id: string) => {
      for (const [, data] of qc.getQueriesData<PlansHome>({ queryKey: ['plans', 'home'] })) {
        const hit = data?.plans.find((p) => p.id === id) ?? data?.mine.find((p) => p.id === id);
        if (hit) return hit;
      }
      return null;
    },
    [qc],
  );
}
export { usePlanSeen } from './seen';

// ── Sécurité (V7-Securite) ───────────────────────────────────────────────────
/** Bloquer une personne de la tablée par sa place (identité jamais révélée) ; on quitte la table, sauf son plan. */
export function useBlockSeat(planId: string) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (seatKey: string) => api.plans.block(planId, seatKey),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: planKeys.all });
      void qc.invalidateQueries({ queryKey: keys.links });
    },
  });
}

/** Signaler un plan, une personne de la tablée (`seatKey`) ou un message du chat (`planMessageId`). */
export function useReportPlan() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ReportBody) => api.safety.report(body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: planKeys.all }),
  });
}

/** « Proposer un lieu » : relu à la main par l'équipe, il n'apparaît pas avant d'être validé. */
export function useProposePlace() {
  const api = useApi();
  return useMutation({ mutationFn: (body: PlaceProposalBody) => api.plans.proposePlace(body) });
}
export { useSelfie } from './verif';
