/**
 * Onglet Chats (W-C4) : les bonjours reçus en tête (à accepter ; les présentations du jour vivent dans Rencontres),
 * puis les groupes (invitations, groupes, « Nouveau groupe »), puis « Tes liens » (les conversations à deux), et
 * « Déjà croisés » replié tout en bas (rencontres passées). Ni bandeau de série ni « + ».
 */

import {
  ATurnCard,
  CountPill,
  Sticker,
  Appear,
  Banner,
  EmptyState,
  EncounterHistory,
  LinkList,
  LinkListEmpty,
  LinkListSkeleton,
  LinkRow,
  Stack,
  TabTemplate,
  Text,
  color,
  staggerDelay,
} from '@blowy/ui';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl } from 'react-native';

import { ScreenMotion } from '@/core';
import { historyEntry, useEncounterHistory, useEncounters } from '@/features/encounters';
import { EncountersBlock } from '@/features/encounters/blocks';
import { isMyTurn, isNewLink, sortLinks, timeLabel, useLinks, usePrefetchLink } from '@/features/links';
import { usePet } from '@/features/pet';
import { GroupsBlock, useGroups } from '@/features/groups';
import { plans as plansText } from '@/locales/plans';
import { formatDate } from '@/locales/runtime';
import { autour } from '@/locales/autour';
import { chats as t } from '@/locales/chats';
import { rencontres as rencontresText } from '@/locales/rencontres';
import { voisins } from '@/locales/voisins';
import { chatsNuit } from '@/locales/chats-nuit';

export default function ChatsScreen() {
  const router = useRouter();
  const links = useLinks();
  const groups = useGroups();
  const encounters = useEncounters();
  // « Déjà croisés » : relu à chaque retour sur l'onglet (une rencontre acceptée ailleurs y apparaît).
  const history = useEncounterHistory();
  const refetchHistory = history.refetch;
  useFocusEffect(
    useCallback(() => {
      void refetchHistory();
    }, [refetchHistory]),
  );
  const pet = usePet();
  const [refreshing, setRefreshing] = useState(false);

  const list = sortLinks(links.data ?? []);
  const liveLinks = list.filter((l) => l.status === 'active').length;
  const unread = list.reduce((n, l) => n + l.unread, 0) + (groups.data?.groups ?? []).reduce((n, x) => n + x.unread, 0);
  const now = new Date();
  const hellos = encounters.data?.incoming.length ?? 0;
  // Les chats qu'on a le plus de chances d'ouvrir (non lus, puis les premiers de la liste) : leurs messages sont lus
  // d'avance, le chat s'ouvre déjà rempli. Au plus 3, et pas plus d'une fois par 15 s (cache).
  const prefetch = usePrefetchLink();
  const likely = list
    .filter((l) => l.status === 'active')
    .sort((a, b) => b.unread - a.unread)
    .slice(0, 3)
    .map((l) => l.id)
    .join(',');
  useEffect(() => {
    if (likely) for (const id of likely.split(',')) prefetch(id);
  }, [likely, prefetch]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([links.refetch(), groups.refetch(), encounters.refetch(), history.refetch()]);
    setRefreshing(false);
  };

  return (
    <ScreenMotion>
      <TabTemplate
        title={plansText.chats.heading}
        right={
          // W-C4 : le nombre de liens dans une pilule, avec le cœur de verre ; les non lus sont dans l'onglet.
          liveLinks > 0 ? (
            <CountPill objet="coeur" label={chatsNuit.links(liveLinks)} accessibilityLabel={unread > 0 ? `${chatsNuit.links(liveLinks)}, ${plansText.chats.unread(unread)}` : chatsNuit.links(liveLinks)} />
          ) : undefined
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.mute} />}
      >
        {/* Les bonjours reçus (GET /v1/encounters), au-dessus des groupes et des liens ; l'autocollant les compte. */}
        {hellos > 0 ? <Sticker label={chatsNuit.hellos(hellos)} tone="pink" rotate={-3} font="display" size="sm" /> : null}
        <EncountersBlock petName={pet.data?.pet.name ?? ''} today={false} />

        <GroupsBlock links={liveLinks} now={now} onOpen={(id) => router.push(`/groupe/${id}`)} onCreate={() => router.push('/groupe/nouveau')} />

        {/* « Tes liens ». */}
        {list.length > 0 ? (
          <Text variant="bodyBold" size={18} accessibilityRole="header">
            {plansText.chats.links}
          </Text>
        ) : null}

        {links.isError && !links.data ? (
          <Banner
            tone="error"
            title={t.errorTitle}
            text={links.error.message}
            actionLabel={t.retry}
            onAction={() => void links.refetch()}
          />
        ) : null}

        {links.isPending ? (
          <LinkListSkeleton />
        ) : list.length === 0 && !links.isError ? (
          <LinkListEmpty>
            <EmptyState
              peek
              seed={pet.data?.pet.id}
              species={pet.data?.pet.species ?? 'nino'}
              mood="neutre"
              title={t.emptyTitle}
              text={t.emptyText(pet.data?.pet.name ?? t.yourPet)}
              actionLabel={t.emptyAction}
              onAction={() => router.navigate('/(tabs)/rencontres')}
            />
          </LinkListEmpty>
        ) : list.length === 0 ? null : (
          <LinkList>
            {list.map((l, i) => (
              <Appear key={l.id} once={`chats:${l.id}`} delay={staggerDelay(i)}>
                {isMyTurn(l) && l.status === 'active' ? (
                  // Carte « À toi » : le lien où c'est ton tour (V7-Chats, 1796901770-b105) ; les autres restent sobres.
                  (() => {
                    const time = l.lastMessage ? timeLabel(l.lastMessage.at, now) : '';
                    const msg = l.lastMessage?.preview ?? t.emptyPreview;
                    const from = l.originPlan
                      ? autour.metOn(
                          formatDate(`${l.originPlan.localDay}T12:00:00Z`, { weekday: 'long' }),
                        )
                      : t.introducedBy(l.myPet.name);
                    return (
                      <ATurnCard
                        name={l.other.displayName}
                        avatarUrl={l.other.avatarUrl}
                        theirPet={l.other.pet}
                        mySpecies={l.myPet.species}
                        bubble={plansText.chats.aToiBubble(l.other.displayName)}
                        time={time}
                        lead={l.unread > 1 ? plansText.chats.aToiLead(l.unread) : null}
                        message={msg}
                        provenance={from}
                        replyLabel={plansText.chats.aToiReply}
                        accessibilityLabel={plansText.chats.aToiA11y(
                          l.other.displayName,
                          l.unread,
                          time,
                          msg,
                          from,
                        )}
                        onPress={() => {
                          prefetch(l.id);
                          router.push(`/link/${l.id}`);
                        }}
                      />
                    );
                  })()
                ) : (
                  <LinkRow
                    link={l}
                    timeLabel={l.lastMessage ? timeLabel(l.lastMessage.at, now) : undefined}
                    emptyPreview={t.emptyPreview}
                    mood={
                      l.warmth === 'moment' || l.warmth === 'endormi'
                        ? { warmth: l.warmth, label: t.mood[l.warmth] }
                        : undefined
                    }
                    newLabel={isNewLink(l, now) ? t.isNew : undefined}
                    noteLabel={
                      l.originPlan
                        ? autour.metOn(
                            formatDate(`${l.originPlan.localDay}T12:00:00Z`, { weekday: 'long' }),
                          )
                        : isNewLink(l, now)
                          ? t.introducedBy(l.myPet.name)
                          : undefined
                    }
                    previewAuthor={
                      l.lastMessage?.author === 'my_pet'
                        ? `${l.myPet.name} :`
                        : l.lastMessage?.author === 'other_pet'
                          ? `${l.other.pet.name} :`
                          : undefined
                    }
                    streak={0}
                    streakUnit={t.streakUnit}
                    onPress={() => {
                      prefetch(l.id);
                      router.push(`/link/${l.id}`);
                    }}
                  />
                )}
              </Appear>
            ))}
          </LinkList>
        )}

        {/* Rencontres passées (liés, rangés, pas cette fois, en attente), repliées en bas : jamais une personne bloquée. */}
        <EncounterHistory
          title={voisins.history}
          collapsible
          entries={history.items.map((item) =>
            historyEntry(item, (linkId) => router.push(`/link/${linkId}`)),
          )}
          moreLabel={rencontresText.history.more}
          onMore={history.hasNextPage ? () => void history.fetchNextPage() : undefined}
          loadingMore={history.isFetchingNextPage}
        />
      </TabTemplate>
    </ScreenMotion>
  );
}
