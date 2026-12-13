/**
 * Onglet Chats (W-C4) : « CHATS » et la pastille des liens, l'étiquette rose « 1 BONJOUR À RENDRE » et une carte
 * compacte par bonjour reçu (médaillon, « Léa t’a dit bonjour », « 86 % · 3 points communs » quand l'explication
 * existe, « Accepter » ; la carte ouvre la fiche), puis une seule liste de conversations, liens et groupes mêlés, la
 * plus récente d'abord (médaillon, dernier message, heure, point non lu). En bas de la liste, hors maquette : la
 * ligne « Groupes » (invitations, nouveau groupe), seule entrée des groupes.
 */
import type { GroupSummary, Link } from '@blowy/contract';
import { kit } from '@blowy/tokens';
import { Banner, ConversationRow, CountChip, HelloCardNight, ItemRow, ListTemplate, NightCard, Skeleton, TiltTag, Typo, Verre } from '@blowy/ui';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { ScreenMotion } from '@/core';
import { useAcceptEncounter, useEncounters } from '@/features/encounters';
import { habitVerre } from '@/features/habits';
import { errorText, timeLabel, useLinks, usePrefetchLink } from '@/features/links';
import { useGroups } from '@/features/groups';
import { chats as t } from '@/locales/chats';
import { chatsNuit as n } from '@/locales/chats-nuit';
import { plans as plansText } from '@/locales/plans';
import { rencontre as rt, rencontres as listText } from '@/locales/rencontres';

type Row = { kind: 'link'; at: string; link: Link } | { kind: 'group'; at: string; group: GroupSummary };

export default function ChatsScreen() {
  const router = useRouter();
  const links = useLinks();
  const groups = useGroups();
  const encounters = useEncounters();
  const accept = useAcceptEncounter();
  const prefetch = usePrefetchLink();

  const list = (links.data ?? []).filter((l) => l.status !== 'archived');
  const liveLinks = list.filter((l) => l.status === 'active').length;
  const unread = list.reduce((s, l) => s + l.unread, 0) + (groups.data?.groups ?? []).reduce((s, x) => s + x.unread, 0);
  const hellos = encounters.data?.incoming ?? [];
  const now = new Date();
  const rows: Row[] = [
    ...list.map((l): Row => ({ kind: 'link', at: l.lastMessage?.at ?? l.createdAt, link: l })),
    ...(groups.data?.groups ?? []).filter((g) => g.status !== 'closed').map((g): Row => ({ kind: 'group', at: g.lastMessage?.at ?? g.createdAt, group: g })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  // Les chats qu'on a le plus de chances d'ouvrir (non lus d'abord) : leurs messages sont lus d'avance.
  const likely = list
    .filter((l) => l.status === 'active')
    .sort((a, b) => b.unread - a.unread)
    .slice(0, 3)
    .map((l) => l.id)
    .join(',');
  useEffect(() => {
    if (likely) for (const id of likely.split(',')) prefetch(id);
  }, [likely, prefetch]);
  const showGroups = liveLinks >= 2 || (groups.data?.groups.length ?? 0) > 0 || (groups.data?.invitations.length ?? 0) > 0;

  return (
    <ScreenMotion>
      <ListTemplate
        title={plansText.chats.heading}
        right={
          liveLinks > 0 ? (
            <CountChip icon="coeur" label={n.links(liveLinks)} accessibilityLabel={unread > 0 ? `${n.links(liveLinks)}, ${plansText.chats.unread(unread)}` : n.links(liveLinks)} />
          ) : null
        }
        flowTop={hellos.length ? 122 : 132}
      >
        {hellos.length ? <TiltTag label={n.hellos(hellos.length)} tone="pink" rotate={-3} size={14} /> : null}
        {hellos.map((h) => (
          <HelloCardNight
            key={h.id}
            species={h.from.pet.species}
            outfit={h.from.pet.outfit}
            title={n.helloTitle(h.from.displayName)}
            // Le pourcentage seulement avec son explication (jamais un chiffre seul).
            subtitle={h.explanation ? n.helloSub(rt.percent(h.compatibility), h.explanation.common.length) : null}
            actionLabel={n.accept}
            loading={accept.isPending && accept.variables === h.id}
            onAction={() => accept.mutate(h.id, { onSuccess: (link) => router.push(`/link/${link.id}`) })}
            onOpen={() => router.push({ pathname: '/rencontre/[userId]', params: { userId: h.from.id } })}
            openLabel={n.helloOpen(h.from.displayName)}
          />
        ))}
        {accept.isError ? <Banner tone="error" text={errorText(accept.error, listText.actionError)} onClose={() => accept.reset()} /> : null}
        {links.isError && !links.data ? <Banner tone="error" title={t.errorTitle} text={links.error.message} actionLabel={t.retry} onAction={() => void links.refetch()} /> : null}
        {links.isPending ? (
          <Skeleton height={260} radius="lg" />
        ) : rows.length === 0 && !showGroups ? (
          <Typo size={15} color={kit.texte2} style={{ marginHorizontal: 8 }}>
            {n.empty}
          </Typo>
        ) : (
          <NightCard gap={6}>
            {rows.map((r) =>
              r.kind === 'link' ? (
                <ConversationRow
                  key={r.link.id}
                  avatar={{ species: r.link.other.pet.species, outfit: r.link.other.pet.outfit, ring: r.link.unread > 0 }}
                  title={r.link.other.displayName}
                  preview={
                    r.link.lastMessage
                      ? `${r.link.lastMessage.author === 'my_pet' ? `${r.link.myPet.name} : ` : r.link.lastMessage.author === 'other_pet' ? `${r.link.other.pet.name} : ` : ''}${r.link.lastMessage.preview}`
                      : t.emptyPreview
                  }
                  time={r.link.lastMessage ? timeLabel(r.link.lastMessage.at, now) : undefined}
                  unread={r.link.unread > 0}
                  unreadLabel={n.unread}
                  onPress={() => {
                    prefetch(r.link.id);
                    router.push(`/link/${r.link.id}`);
                  }}
                />
              ) : (
                <ConversationRow
                  key={r.group.id}
                  avatar={{ verre: r.group.habit ? habitVerre(r.group.habit.habitId) : 'bulle' }}
                  title={r.group.name}
                  preview={r.group.lastMessage?.preview ?? n.groupPreview(r.group.memberCount)}
                  time={r.group.lastMessage ? timeLabel(r.group.lastMessage.at, now) : undefined}
                  unread={r.group.unread > 0}
                  unreadLabel={n.unread}
                  onPress={() => router.push(`/groupe/${r.group.id}`)}
                />
              ),
            )}
            {showGroups ? (
              <ItemRow left={<Verre name="main" size={44} />} title={n.groupsTitle} subtitle={n.groupsSub} chevron onPress={() => router.push('/(tabs)/groupes')} />
            ) : null}
          </NightCard>
        )}
      </ListTemplate>
    </ScreenMotion>
  );
}
