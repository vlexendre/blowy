/**
 * Onglet Chats : « Plans en cours » en haut (les miens, posés ou rejoints, encore vivants), puis les coucous reçus et
 * les présentations du jour, puis « Tes liens » (les conversations à deux), et
 * « Déjà croisés » replié tout en bas (rencontres passées, ADA 2027). Les bonjours reçus vivent dans Quartier (un
 * évènement, un seul endroit). Ni bandeau de série ni « + » (§3.13) : on rencontre par les plans.
 */

import {
  ATurnCard,
  Appear,
  Banner,
  EmptyState,
  EncounterHistory,
  LinkList,
  LinkListEmpty,
  LinkListSkeleton,
  LinkRow,
  PlanRow,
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
import { cardFaces, livePlans, PLACE_OBJET, planInfo, useMyPlans, whenLabel } from '@/features/plans';
import { plans as plansText } from '@/locales/plans';
import { formatDate } from '@/locales/runtime';
import { chats as t } from '@/locales/chats';
import { rencontres as rencontresText } from '@/locales/rencontres';
import { voisins } from '@/locales/voisins';

export default function ChatsScreen() {
  const router = useRouter();
  const links = useLinks();
  const myPlans = useMyPlans();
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
  const plansNow = livePlans(myPlans.data?.plans ?? []);
  const unread = list.reduce((n, l) => n + l.unread, 0) + plansNow.reduce((n, p) => n + p.unread, 0);
  const now = new Date();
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
    await Promise.all([links.refetch(), myPlans.refetch(), encounters.refetch(), history.refetch()]);
    setRefreshing(false);
  };

  return (
    <ScreenMotion>
      <TabTemplate
        wash={pet.data?.pet.species}
        title={plansText.chats.heading}
        right={
          unread > 0 ? (
            <Text size={15} muted>
              {plansText.chats.unread(unread)}
            </Text>
          ) : undefined
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.mute} />}
      >
        {/* Plans en cours (V7-Chats) : les miens, posés ou rejoints, encore vivants ; une ligne chacun → la fiche. */}

        {/* Les chats des plans en haut (fondateur), puis les coucous et présentations, puis les conversations à deux. */}
        {plansNow.length > 0 ? (
          <Stack gap={6}>
            <Text variant="bodyBold" size={18} accessibilityRole="header">
              {plansText.chats.title}
            </Text>
            <Stack gap={10}>
              {plansNow.map((p) => {
                const confirmed = p.status === 'confirmed' && p.my === 'confirmed';
                return (
                  <PlanRow
                    key={p.id}
                    title={p.title}
                    info={whenLabel(p)}
                    objet={PLACE_OBJET[p.place.kind]}
                    seats={cardFaces(p)}
                    seatsA11y={plansText.seatsA11y(p.seatsTaken, p.capacity)}
                    confirmed={confirmed}
                    tint={p.place.kind}
                    onPress={() =>
                      router.push(
                        confirmed
                          ? { pathname: '/plan/[id]/chat', params: { id: p.id } }
                          : { pathname: '/plan/[id]', params: { id: p.id } },
                      )
                    }
                    accessibilityLabel={plansText.chats.rowA11y(
                      p.title,
                      planInfo(p),
                      confirmed ? plansText.chats.confirmed : plansText.chats.waiting,
                      p.unread,
                    )}
                  />
                );
              })}
            </Stack>
          </Stack>
        ) : null}

        {/* Cœur 1:1 : les coucous reçus et les présentations du jour (GET /v1/encounters), au-dessus des liens. */}
        <EncountersBlock petName={pet.data?.pet.name ?? ''} />

        {/* « Tes liens », même sans plan en cours (V7-Chats). */}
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
        ) : list.length === 0 && plansNow.length === 0 && !links.isError ? (
          <LinkListEmpty>
            <EmptyState
              peek
              seed={pet.data?.pet.id}
              species={pet.data?.pet.species ?? 'nino'}
              mood="neutre"
              title={plansText.chats.emptyTitle}
              text={plansText.chats.emptyText}
              actionLabel={plansText.chats.emptyAction}
              onAction={() => router.navigate('/(tabs)/quartier')}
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
                      ? plansText.chats.metAt(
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
                        ? plansText.chats.metAt(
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
