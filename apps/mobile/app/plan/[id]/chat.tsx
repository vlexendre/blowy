/**
 * Chat du plan (V7-ChatPlan), éphémère : la tablée confirmée seulement, le brise-glace du minimoa, les événements
 * (« Tom s’assoit à la table. »), l'envoi optimiste ; il s'efface le lendemain à midi (écran `efface`, puis « C’était
 * comment ? »). Appui long sur un message : le signaler. « … » : la sécurité du plan.
 */
import type { PlanMessage, PlanSeat } from '@blowy/contract';
import { Banner, Button, ChatThread, Composer, EmptyState, type MessageLook, NoticePanel, PlanChatHeader, ScreenTemplate, Skeleton, Stack } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ScreenMotion } from '@/core';
import { chatDayLabel } from '@/features/links/format';
import { useMe } from '@/features/me';
import { detailInfo, flattenPlanMessages, localClock, seatFaces, useMarkPlanRead, usePlan, usePlanMessages, useSendPlanMessage } from '@/features/plans';
import { plans as t } from '@/locales/plans';

const uuid = (): string => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

const AUTHOR: Record<PlanMessage['author'], MessageLook['author']> = { me: 'me', other: 'other', pet: 'other_pet', system: 'system' };

export default function PlanChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const me = useMe().data;
  const plan = usePlan(id).data;
  const thread = usePlanMessages(id);
  const mySeat = plan?.seats.find((s) => s.me) ?? null;
  const send = useSendPlanMessage(id, { name: mySeat?.displayName ?? null, seatKey: mySeat?.key ?? null });
  const read = useMarkPlanRead(id);
  const [draft, setDraft] = useState('');
  const pages = thread.data?.pages;
  const messages = useMemo(() => flattenPlanMessages(pages), [pages]);
  const first = pages?.[0];
  const closed = first?.closed ?? false;
  const newest = messages[messages.length - 1]?.id;
  const { mutate: markRead } = read;
  useEffect(() => {
    if (newest && !closed) markRead();
  }, [newest, closed, markRead]);

  const seatsByKey = useMemo(() => new Map((plan?.seats ?? []).map((s) => [s.key, s])), [plan]);
  const looks: MessageLook[] = useMemo(
    () =>
      messages.map((m) => ({
        id: m.id,
        key: m.clientId ?? m.id,
        author: AUTHOR[m.author],
        kind: m.kind === 'event' ? 'event' : 'text',
        body: m.body,
        mediaUrl: null,
        at: m.createdAt,
        petRole: m.author === 'pet' ? 'icebreaker' : null,
        status: send.isPending && send.variables?.clientId === m.id ? 'sending' : undefined,
      })),
    [messages, send.isPending, send.variables],
  );
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const whoIs = useCallback(
    (look: MessageLook) => {
      const m = byId.get(look.id);
      const seat: PlanSeat | undefined = m?.seatKey ? seatsByKey.get(m.seatKey) : undefined;
      if (!m || !seat) return undefined;
      return { key: seat.key, name: m.authorName ?? seat.displayName ?? '', person: { displayName: seat.displayName ?? '', avatarUrl: seat.avatarUrl, face: seat.face, pet: seat.pet } };
    },
    [byId, seatsByKey],
  );
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = thread;
  const older = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/plan/[id]', params: { id } }));
  const eraseLabel = (() => {
    if (!first) return null;
    const { hour, minute } = localClock(first.erasesAt);
    const today = new Date().toDateString() === new Date(first.erasesAt).toDateString();
    return t.chat.erases(today ? 'today' : 'tomorrow', hour === 12 && minute === 0 ? t.chat.noon : t.clock(hour, minute));
  })();
  const host = plan?.seats.find((s) => s.host);
  const header = plan ? (
    <PlanChatHeader
      title={plan.title}
      info={detailInfo(plan)}
      erases={closed ? null : eraseLabel}
      seats={seatFaces(plan.seats, plan.seats.length)}
      seatsA11y={plan.seats.map((s) => s.displayName).filter(Boolean).join(', ')}
      onBack={back}
      backLabel={t.chat.back}
      onOpenPlan={() => router.push({ pathname: '/plan/[id]', params: { id } })}
      openPlanLabel={t.chat.planA11y}
      onMore={() => router.push({ pathname: '/plan/[id]/securite', params: { id } })}
      moreLabel={t.plan.more}
    />
  ) : null;

  if (closed) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={header} footer={<Button label={t.chat.after} block onPress={() => router.replace({ pathname: '/plan/[id]/lendemain', params: { id } })} />}>
          <NoticePanel pet={me ? { species: me.pet.species, outfit: me.pet.outfit } : null} title={t.chat.erased} text={t.chat.erasedText} />
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const submit = () => {
    const body = draft.trim();
    if (!body) return;
    setDraft('');
    send.mutate({ body, clientId: uuid() });
  };

  return (
    <ScreenMotion>
      <ScreenTemplate
        header={header}
        scroll={false}
        padded={false}
        footer={<Composer value={draft} onChangeText={setDraft} onSend={submit} placeholder={t.chat.placeholder} sendLabel={t.chat.send} maxLength={2000} />}
      >
        {send.isError ? <Banner tone="error" text={t.chat.sendError} onClose={() => send.reset()} /> : null}
        {thread.isPending ? (
          <Stack gap={10} top={12}>
            <Skeleton width="60%" height={52} radius="lg" />
            <Skeleton width="50%" height={44} radius="lg" />
          </Stack>
        ) : me && host ? (
          <ChatThread
            messages={looks}
            myPet={me.pet}
            other={{ displayName: host.displayName ?? '', avatarUrl: host.avatarUrl, face: host.face, pet: host.pet }}
            dayLabel={(d) => chatDayLabel(d)}
            onEndReached={older}
            loadingOlder={isFetchingNextPage}
            whoIs={whoIs}
            roleLabel={(_role, name) => t.chat.icebreaker(name)}
            empty={<EmptyState peek seed={id} species={me.pet.species} mood="salut" title={t.chat.emptyTitle} text={t.chat.emptyText} />}
          />
        ) : null}
      </ScreenTemplate>
    </ScreenMotion>
  );
}
