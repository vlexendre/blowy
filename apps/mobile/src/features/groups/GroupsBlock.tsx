/**
 * Les groupes (spéc. §26) dans l'onglet Chats, au-dessus des liens : invitations en attente (accepter / refuser), puis
 * les groupes du plus actif au moins actif. « Nouveau groupe » : la création, ou Minimoa+ quand la limite est atteinte.
 * Rien quand il n'y a ni groupe, ni invitation, ni deux liens vivants (de quoi en créer un).
 */
import type { GroupInvitation, Groups, GroupSummary } from '@blowy/contract';
import { Appear, Banner, Button, GroupInviteRow, GroupRow, SectionHeader, SheetTemplate, Stack, Text, staggerDelay } from '@blowy/ui';
import { useState } from 'react';

import { errorText, timeLabel } from '@/features/links';
import { openPlus } from '@/features/plus';
import { chats as chatsText } from '@/locales/chats';
import { groupes } from '@/locales/groupes';
import { habitudes } from '@/locales/habitudes';

import { sortGroups, useAcceptGroup, useDeclineGroup, useGroups } from './index';

const g = groupes.list;

/** La section des groupes : dès qu'il y a un groupe, une invitation, ou deux liens vivants (de quoi en créer un). */
export const showGroups = (data: Groups | undefined, liveLinks: number): boolean =>
  !!data && (data.groups.some((x) => x.status !== 'closed') || data.invitations.length > 0 || liveLinks >= 2);

const statusOf = (x: GroupSummary): string | undefined =>
  x.status === 'forming' ? g.forming : x.status === 'asleep' ? g.asleep : x.status === 'closed' ? g.closed : undefined;

export function GroupsBlock({ links, now, onOpen, onCreate, invitationsOnly }: { links: number; now: Date; onOpen: (id: string) => void; onCreate: () => void; invitationsOnly?: boolean }) {
  const groups = useGroups();
  const accept = useAcceptGroup();
  const decline = useDeclineGroup();
  const [joining, setJoining] = useState<GroupInvitation | null>(null);
  const data = groups.data;
  if (!data || (invitationsOnly ? data.invitations.length === 0 : !showGroups(data, links))) return null;
  const list = sortGroups(data.groups.filter((x) => x.status !== 'closed'));
  const create = () => (data.canCreate ? onCreate() : openPlus('generic'));
  const doAccept = (inv: GroupInvitation) => accept.mutate(inv.groupId, { onSuccess: (detail) => (setJoining(null), onOpen(detail.id)) });
  const failed = accept.isError ? errorText(accept.error, g.actionError) : decline.isError ? errorText(decline.error, g.actionError) : null;
  return (
    <Stack gap={6}>
      {invitationsOnly ? null : <SectionHeader title={g.section} actionLabel={g.newGroup} actionA11y={g.newGroupA11y} onAction={create} />}
      {data.invitations.map((inv) => (
        <GroupInviteRow
          key={inv.groupId}
          pet={inv.invitedBy.pet}
          title={g.invite(inv.invitedBy.displayName, inv.name)}
          subtitle={[inv.habitLabel, g.members(inv.memberCount)].filter(Boolean).join(' · ')}
          acceptLabel={g.accept}
          declineLabel={g.decline}
          // Groupe d'habitude : la transparence (et l'habitude ajoutée) est dite avant de rejoindre.
          onAccept={() => (inv.transparency || inv.addsHabit ? setJoining(inv) : doAccept(inv))}
          onDecline={() => decline.mutate(inv.groupId)}
          accepting={accept.isPending && accept.variables === inv.groupId}
          declining={decline.isPending && decline.variables === inv.groupId}
        />
      ))}
      {failed ? <Banner tone="error" text={failed} onClose={() => (accept.reset(), decline.reset())} closeLabel={groupes.join.cancel} /> : null}
      {(invitationsOnly ? [] : list).map((x, i) => (
        <Appear key={x.id} once={`chats:group:${x.id}`} delay={staggerDelay(i)}>
          <GroupRow
            name={x.name}
            emoji={x.habit ? habitudes.habits.emoji[x.habit.habitId] : undefined}
            preview={x.lastMessage?.preview ?? g.noMessage}
            timeLabel={x.lastMessage ? timeLabel(x.lastMessage.at, now) : undefined}
            unread={x.unread}
            habit={x.habit ? { lives: x.habit.lives, maxLives: x.habit.maxLives, streak: x.habit.streak, streakUnit: chatsText.streakUnit } : null}
            statusLabel={statusOf(x)}
            onPress={() => onOpen(x.id)}
          />
        </Appear>
      ))}
      <SheetTemplate
        visible={!!joining}
        onClose={() => setJoining(null)}
        title={joining ? groupes.join.title(joining.name) : undefined}
        closeLabel={groupes.join.cancel}
        footer={
          <>
            <Button label={groupes.join.confirm} loading={accept.isPending} onPress={() => joining && doAccept(joining)} />
            <Button label={groupes.join.cancel} variant="ghost" onPress={() => setJoining(null)} />
          </>
        }
      >
        {joining?.transparency ? <Text size={15}>{joining.transparency}</Text> : null}
        {joining?.addsHabit && joining.habitLabel ? (
          <Text size={15} muted>
            {groupes.join.addsHabit(joining.habitLabel)}
          </Text>
        ) : null}
      </SheetTemplate>
    </Stack>
  );
}
