/**
 * Accueil, onglet Minimoa (W-Accueil) : trois blocs dans un seul défilement. 1. la scène du minimoa (`HomePanel` :
 * nom, humeur, « Garde-robe », bulle, soins à cheval sur le bas, « Le réveiller » en sieste) ; 2. les questions du jour
 * (`GET /v1/seance`, `SeanceTodayCard` : « Commencer », le seul bouton principal, ou « Séance faite », avec la série
 * sobre) ; 3. « J’ai quelqu’un pour toi » : ta personne du jour (fin de séance), sinon la première personne présentée
 * aujourd'hui (`GET /v1/encounters`) → sa fiche. Un objet gagné s'y fête (`UnlockCelebration`, une feuille à la
 * fois). `blowy://chemin` ouvre la séance s'il y en a une à faire (`?chemin=1`).
 */
import { ApiError } from '@blowy/api-client';
import { SESSION_SIZE } from '@/features/chemin';
import {
  Banner,
  Button,
  DayTimeline,
  Greeting,
  StreakHead,
  HomeTemplate,
  PetHomeSkeleton,
  PetRefresh,
  PresentCard,
  SeanceTodayCard,
  SheetTemplate,
  Skeleton,
  Stack,
  StreakDots,
  type StreakDayState,
  StreakWeeks,
  Text,
  Title,
} from '@blowy/ui';
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ScreenMotion } from '@/core';
import { HomePanel, homeState, isEvening, useHomeCompact, usePetPlay } from '@/features/home';
import { useMe } from '@/features/me';
import { errorText } from '@/features/links';
import { usePushIntroOnce, usePushPermission } from '@/features/notifications';
import { useLivePet, usePetSleep, useUnlocks } from '@/features/pet';
import { useEncounters } from '@/features/encounters';
import { useDailySeance, useRetrySkips, useSeanceResults, useSetAside, visiblePeople } from '@/features/seance';
import { useBlocks } from '@/features/safety';
import { plans as plansText } from '@/locales/plans';
import { UnlockCelebration } from '@/features/pet/UnlockCelebration';
import { accueil as t } from '@/locales/accueil';
import { autour } from '@/locales/autour';
import { common } from '@/locales/common';

export default function PetHome() {
  const router = useRouter();
  const pet = useLivePet();
  const chemin = useDailySeance();
  const encounters = useEncounters();
  const params = useLocalSearchParams<{ chemin?: string }>();
  const focused = useIsFocused();
  const p = pet.data?.pet;
  // Sommeil : jamais les premières 24 h ni la nuit ; le jour, il s'endort au repos.
  const sleep = usePetSleep(p?.bornAt);
  const [asleep, setAsleep] = useState(false);
  const play = usePetPlay({
    petId: p?.id,
    needs: p?.needs,
    night: sleep.night && !sleep.firstDay,
    focused,
    hello: t.hello,
  });
  const unlocksWaiting = useUnlocks((s) => s.queue.length > 0);
  const push = usePushPermission();
  const compact = useHomeCompact();
  const [refreshing, setRefreshing] = useState(false);

  const cm = chemin.data;
  // « Ta personne du jour » : la fin de séance que l'API garde pour la journée (D11), sinon celle de cet appareil.
  const stored = useSeanceResults((r) => (cm?.day ? r.results[cm.day]?.people : undefined));
  const setAside = useSetAside();
  useRetrySkips();
  const blocked = new Set((useBlocks().data ?? []).map((b) => b.userId));
  const todayPeople = visiblePeople((cm?.state === 'done' ? cm.result?.people : undefined) ?? stored, cm?.day, setAside, blocked);
  const me = useMe().data;
  const [serie, setSerie] = useState(false);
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
    await Promise.all([pet.refetch(), chemin.refetch(), encounters.refetch()]);
    setRefreshing(false);
  };

  if (!p) {
    return (
      <ScreenMotion>
        <HomeTemplate compact={compact}>
          {pet.isPending ? (
            <PetHomeSkeleton />
          ) : (
            <Banner
              tone="error"
              title={t.loadError}
              text={t.loadErrorText}
              actionLabel={t.retry}
              onAction={() => void pet.refetch()}
            />
          )}
        </HomeTemplate>
      </ScreenMotion>
    );
  }

  // La série se montre à partir de 2 jours, jamais une perte.
  const streakDays = cm?.streak?.current ?? 0;
  const streak =
    streakDays >= 2
      ? {
          label: t.streak(streakDays),
          accessibilityLabel: t.streakA11y(streakDays),
          onPress: () => router.push('/pet/serie'),
        }
      : null;
  // Série compacte (passe « chaleur ») : l'allumette, le nombre, la semaine en 7 points ; la feuille Série au toucher.
  const week = cm?.streak?.week ?? [];
  // Le jour de la séance (serveur), pas l'horloge du téléphone.
  const todayIdx = cm?.day ? (new Date(`${cm.day}T12:00:00Z`).getUTCDay() + 6) % 7 : (new Date().getDay() + 6) % 7;
  const ch = plansText.chaleur;
  const streakSlot =
    streakDays >= 2 && week.length === 7 ? (
      <StreakDots
        count={streakDays}
        week={week}
        today={todayIdx}
        accessibilityLabel={ch.streakA11y(streakDays, week.filter(Boolean).length)}
        accessibilityHint={ch.streakHint}
        onPress={() => setSerie(true)}
      />
    ) : null;
  // Feuille Série : les trois semaines de l'API (D12, la dernière = en cours ; « à venir » aujourd'hui = pas encore
  // faite), sinon la semaine seule (ancienne API). `none` : avant l'inscription, pastille neutre.
  const fromApi = (d: string, i: number, current: boolean): StreakDayState =>
    current && i === todayIdx ? (d === 'done' ? 'todayDone' : 'today') : d === 'done' || d === 'missed' || d === 'future' || d === 'none' ? d : 'none';
  const apiWeeks = cm?.streak?.weeks ?? [];
  const weekLabels = [ch.twoWeeks, ch.lastWeek, ch.thisWeek].slice(3 - apiWeeks.length);
  const serieWeeks: { key: string; label: string; days: StreakDayState[] }[] = apiWeeks.length
    ? apiWeeks.map((w, wi) => ({ key: w.monday, label: weekLabels[wi] ?? ch.thisWeek, days: w.days.map((d, i) => fromApi(d, i, wi === apiWeeks.length - 1)) }))
    : [{ key: 'now', label: ch.thisWeek, days: week.map((done, i) => (i === todayIdx ? (done ? 'todayDone' : 'today') : done ? 'done' : i < todayIdx ? 'missed' : 'future')) }];
  const person = todayPeople?.[0];
  // « J’ai quelqu’un pour toi » : sans personne du jour de la séance, la première présentation du jour pas encore saluée.
  const introduced = person ? null : (encounters.data?.suggestions.find((x) => !x.waved && !blocked.has(x.user.id)) ?? null);
  const speech =
    play.said ??
    (state.bubble === 'sleep'
      ? t.sleepLine
      : state.bubble === 'questions'
        ? t.questionsLine(SESSION_SIZE)
        : state.bubble === 'done'
          ? person || introduced
            ? autour.home.speech
            : t.restLine
          : null);
  const careError =
    play.care.isError && !(play.care.error instanceof ApiError && play.care.error.code === 'already_done');

  return (
    <ScreenMotion>
      <PetRefresh species={p.species} refreshing={refreshing} onRefresh={() => void refresh()}>
        {(scroll) => (
          <HomeTemplate {...scroll} compact={compact} wash={p.species}>
            <Greeting text={t.greet(isEvening(), me?.displayName ?? '')} />
            <HomePanel
              pet={p}
              mood={state.mood}
              speech={speech}
              play={play}
              sleepAfter={sleep.sleepAfter}
              onSleepChange={setAsleep}
              onWardrobe={() => router.push('/pet/garde-robe')}
            />
            {careError ? (
              <Banner
                tone="error"
                text={errorText(play.care.error, t.careError)}
                onClose={() => play.care.reset()}
              />
            ) : null}
            {/* « Ta journée » : les questions du jour, puis la personne que ton minimoa te présente, reliées par un fil. */}
            <DayTimeline
              items={[
                {
                  key: 'seance',
                  peek: 0,
                  state: state.seance === 'done' ? 'done' : 'current',
                  node:
                    state.seance === null ? (
                      chemin.isError ? (
                        <Banner
                          tone="info"
                          text={t.seanceError}
                          actionLabel={t.retry}
                          onAction={() => void chemin.refetch()}
                        />
                      ) : (
                        <Skeleton height={compact ? 150 : 180} radius="lg" />
                      )
                    ) : (
                      <SeanceTodayCard
                        compact={compact}
                        doneLabel={t.seanceDone}
                        streak={streak}
                        streakSlot={streakSlot}
                        todo={
                          state.seance === 'todo'
                            ? {
                                kicker: t.seanceKicker,
                                title: cm?.title || t.seanceTitle,
                                line: t.seanceLine,
                                startLabel: t.start,
                                onStart: openSeance,
                              }
                            : null
                        }
                      />
                    ),
                },
                ...(person
                  ? [
                      {
                        key: 'personne',
                        peek: 26,
                        state: 'current' as const,
                        node: (
                          <PresentCard
                            kicker={autour.home.kicker}
                            title={ch.presentTitle(p.name, person.suggestion.user.displayName)}
                            line={person.together.points[0] ?? person.line}
                            person={person.suggestion.user}
                            onPress={() =>
                              router.push({
                                pathname: '/presente/[userId]',
                                params: { userId: person.suggestion.user.id },
                              })
                            }
                            accessibilityLabel={ch.presentA11y(
                              p.name,
                              person.suggestion.user.displayName,
                              person.together.points[0] ?? person.line,
                            )}
                          />
                        ),
                      },
                    ]
                  : []),
                ...(introduced
                  ? [
                      {
                        key: 'presente',
                        peek: 26,
                        state: 'current' as const,
                        node: (
                          <PresentCard
                            kicker={autour.home.kicker}
                            title={autour.home.title(p.name, introduced.user.displayName)}
                            line={introduced.explanation.common[0]?.text ?? introduced.intro}
                            person={introduced.user}
                            onPress={() => router.push({ pathname: '/rencontre/[userId]', params: { userId: introduced.user.id } })}
                            accessibilityLabel={autour.home.a11y(p.name, introduced.user.displayName, introduced.explanation.common[0]?.text ?? introduced.intro)}
                          />
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </HomeTemplate>
        )}
      </PetRefresh>
      {/* Feuille Série (passe « chaleur ») : trois semaines (D12), sinon la semaine en cours. */}
      <SheetTemplate
        visible={serie}
        onClose={() => setSerie(false)}
        closeLabel={common.close}
        header={
          // L'allumette, le chiffre et la fermeture sur une ligne : la feuille reste sous 55 % de l'écran.
          <StreakHead count={streakDays} label={ch.streakDays(streakDays)} closeLabel={common.close} onClose={() => setSerie(false)} />
        }
        footer={<Button label={ch.gotIt} block onPress={() => setSerie(false)} />}
      >
        <Stack gap={12}>
          <StreakWeeks weeks={serieWeeks} dayLetters={ch.letters} stateA11y={ch.dayState} dayNames={ch.dayNames} />
          <Stack gap={2}>
            <Text variant="bodyBold" size={16}>
              {ch.streakGrow}
            </Text>
            <Text size={14} muted>
              {`${ch.streakSoft} ${ch.streakPrivate}`}
            </Text>
          </Stack>
        </Stack>
      </SheetTemplate>
      {/* Un objet gagné se fête ici, une feuille à la fois (V6-Debloque). */}
      <UnlockCelebration />
    </ScreenMotion>
  );
}
