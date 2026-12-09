/**
 * Accueil, onglet Minimoa (V7-Accueil) : trois blocs dans un seul défilement. 1. la scène du minimoa (`HomePanel` :
 * nom, humeur, « Garde-robe », bulle, soins à cheval sur le bas, « Le réveiller » en sieste) ; 2. la séance du jour
 * commune (`GET /v1/seance`, `SeanceTodayCard` : « Commencer », le seul bouton principal, ou « Séance faite », avec la
 * série sobre) ; 3. « Ce soir » (`TonightCard`) : l'en-tête mène au Quartier, une ligne de plan (le mien de ce soir, sinon
 * celui que le minimoa met en avant), et « Ouvrir le chat du plan » seulement quand la séance est faite et mon plan
 * confirmé (un seul bouton principal par écran). Un objet gagné s'y fête (`UnlockCelebration`, une feuille à la
 * fois). `blowy://chemin` ouvre la séance s'il y en a une à faire (`?chemin=1`).
 */
import { ApiError } from '@blowy/api-client';
import { SESSION_SIZE } from '@/features/chemin';
import { Banner, HomeTemplate, PetHomeSkeleton, PetRefresh, PlanRow, SeanceTodayCard, Skeleton, TonightCard } from '@blowy/ui';
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ScreenMotion } from '@/core';
import { HomePanel, homeState, useHomeCompact, usePetPlay } from '@/features/home';
import { errorText } from '@/features/links';
import { usePushIntroOnce, usePushPermission } from '@/features/notifications';
import { useLivePet, usePetSleep, useUnlocks } from '@/features/pet';
import { cardFaces, livePlans, mapPlans, PLACE_OBJET, planInfo, usePlansHome } from '@/features/plans';
import { useDailySeance, useSeanceResults } from '@/features/seance';
import { PeopleOfDay } from '@/features/encounters/blocks';
import { plans as plansText } from '@/locales/plans';
import { UnlockCelebration } from '@/features/pet/UnlockCelebration';
import { accueil as t } from '@/locales/accueil';

export default function PetHome() {
  const router = useRouter();
  const pet = useLivePet();
  const chemin = useDailySeance();
  const tonight = usePlansHome({ moment: 'tonight' });
  const params = useLocalSearchParams<{ chemin?: string }>();
  const focused = useIsFocused();
  const p = pet.data?.pet;
  // Sommeil : jamais les premières 24 h ni la nuit ; le jour, il s'endort au repos.
  const sleep = usePetSleep(p?.bornAt);
  const [asleep, setAsleep] = useState(false);
  const play = usePetPlay({ petId: p?.id, needs: p?.needs, night: sleep.night && !sleep.firstDay, focused, hello: t.hello });
  const unlocksWaiting = useUnlocks((s) => s.queue.length > 0);
  const push = usePushPermission();
  const compact = useHomeCompact();
  const [refreshing, setRefreshing] = useState(false);

  const cm = chemin.data;
  // « Ta personne du jour » (cœur 1:1) : celle de la séance de ce jour, si elle vient d'être faite sur cet appareil.
  // Emplacement en attendant la carte de la maquette (composants existants, aucun style nouveau).
  const todayPeople = useSeanceResults((r) => (cm?.day ? r.results[cm.day]?.people : undefined));
  const state = homeState({ today: cm?.state ?? null, asleep, shape: p?.shape ?? '' });
  const openSeance = useCallback(() => router.push('/chemin/seance'), [router]);

  // Relue à chaque retour sur l'accueil (une séance vient peut-être de finir ailleurs).
  const { refetch: refetchChemin } = chemin;
  useFocusEffect(
    useCallback(() => {
      void refetchChemin();
    }, [refetchChemin]),
  );

  // `blowy://chemin` (rappel du matin) : l'accueil, puis la séance du jour s'il y en a une à faire (une fois).
  const opened = useRef(false);
  useEffect(() => {
    if (!params.chemin || opened.current || !cm) return;
    opened.current = true;
    router.setParams({ chemin: undefined });
    if (state.seance === 'todo') openSeance();
  }, [params.chemin, cm, state.seance, router, openSeance]);

  // Notifications : l'écran d'avant-demande monte une fois, au premier passage calme (aucune fête en cours).
  usePushIntroOnce(push.permission, focused && !!p && !!chemin.data && !unlocksWaiting);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([pet.refetch(), chemin.refetch(), tonight.refetch()]);
    setRefreshing(false);
  };

  if (!p) {
    return (
      <ScreenMotion>
        <HomeTemplate compact={compact}>
          {pet.isPending ? (
            <PetHomeSkeleton />
          ) : (
            <Banner tone="error" title={t.loadError} text={t.loadErrorText} actionLabel={t.retry} onAction={() => void pet.refetch()} />
          )}
        </HomeTemplate>
      </ScreenMotion>
    );
  }

  // La série se montre à partir de 2 jours, jamais une perte.
  const streakDays = cm?.streak?.current ?? 0;
  const streak = streakDays >= 2 ? { label: t.streak(streakDays), accessibilityLabel: t.streakA11y(streakDays), onPress: () => router.push('/pet/serie') } : null;
  // « Ce soir » : mon plan de ce soir d'abord, sinon celui que le minimoa met en avant, sinon le premier.
  const h = tonight.data;
  const myTonight = h ? (livePlans(h.mine).find((m) => m.moment === 'tonight') ?? null) : null;
  const shownPlan = myTonight ?? h?.featured?.plan ?? h?.plans[0] ?? null;
  // Le même compte qu'au Quartier (une seule source : les plans de la carte, les miens compris).
  const tonightCount = h ? mapPlans(h).length : 0;
  const openChat = myTonight && myTonight.status === 'confirmed' && state.seance === 'done';
  const speech =
    play.said ?? (state.bubble === 'sleep' ? t.sleepLine : state.bubble === 'questions' ? t.questionsLine(SESSION_SIZE) : state.bubble === 'done' ? (openChat ? plansText.tonightBlock.speechOut : t.restLine) : null);
  const careError = play.care.isError && !(play.care.error instanceof ApiError && play.care.error.code === 'already_done');

  return (
    <ScreenMotion>
      <PetRefresh species={p.species} refreshing={refreshing} onRefresh={() => void refresh()}>
        {(scroll) => (
          <HomeTemplate {...scroll} compact={compact}>
            <HomePanel
              pet={p}
              mood={state.mood}
              speech={speech}
              play={play}
              sleepAfter={sleep.sleepAfter}
              onSleepChange={setAsleep}
              onWardrobe={() => router.push('/pet/garde-robe')}
            />
            {careError ? <Banner tone="error" text={errorText(play.care.error, t.careError)} onClose={() => play.care.reset()} /> : null}
            {state.seance === null ? (
              chemin.isError ? (
                <Banner tone="info" text={t.seanceError} actionLabel={t.retry} onAction={() => void chemin.refetch()} />
              ) : (
                <Skeleton height={compact ? 150 : 180} radius="lg" />
              )
            ) : (
              <SeanceTodayCard
                compact={compact}
                doneLabel={t.seanceDone}
                streak={streak}
                todo={
                  state.seance === 'todo'
                    ? { kicker: t.seanceKicker, title: cm?.title || t.seanceTitle, line: t.seanceLine, startLabel: t.start, onStart: openSeance }
                    : null
                }
              />
            )}
            {todayPeople?.length ? <PeopleOfDay people={todayPeople} /> : null}
            {h ? (
              <TonightCard
                title={tonightCount > 0 ? plansText.tonightBlock.title(tonightCount) : plansText.tonightBlock.empty}
                titleA11y={plansText.tonightBlock.titleA11y(tonightCount)}
                onTitle={() => router.push('/(tabs)/quartier')}
                row={
                  shownPlan ? (
                    <PlanRow
                      title={shownPlan.title}
                      info={planInfo(shownPlan)}
                      objet={PLACE_OBJET[shownPlan.place.kind]}
                      seats={cardFaces(shownPlan)}
                      seatsA11y={plansText.seatsA11y(shownPlan.seatsTaken, shownPlan.capacity)}
                      featured={shownPlan.featured}
                      divider={false}
                      onPress={() => router.push({ pathname: '/plan/[id]', params: { id: shownPlan.id } })}
                      accessibilityLabel={plansText.quartier.pinA11y(shownPlan.title, planInfo(shownPlan), shownPlan.featured)}
                    />
                  ) : null
                }
                action={openChat && myTonight ? { label: plansText.tonightBlock.openChat, onPress: () => router.push({ pathname: '/plan/[id]/chat', params: { id: myTonight.id } }) } : null}
              />
            ) : null}
          </HomeTemplate>
        )}
      </PetRefresh>
      {/* Un objet gagné se fête ici, une feuille à la fois (V6-Debloque). */}
      <UnlockCelebration />
    </ScreenMotion>
  );
}
