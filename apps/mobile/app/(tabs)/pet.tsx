/**
 * Accueil, onglet Minimoa, au point près de W-Accueil : « Ton minimoa » / NINO, la pastille de la série (flamme), le
 * minimoa sur son halo, sa bulle jaune, trois disques de soin (nourrir, jouer, coucher), puis la carte des questions du
 * jour (« Répondre ») et « J’ai quelqu’un pour toi » (ta personne du jour, sinon la première présentation du jour pas
 * encore saluée). Juste après un soin, l'écran passe dans l'état de W-Soin : « Tu t’occupes de », le gain réel du geste
 * (« + 10 », lu dans la réponse du serveur, absent sinon), le minimoa dans la pose du geste, sa réaction, la carte des
 * trois jauges et quatre tuiles de verre (dont « Habiller » → la garde-robe), la dernière cerclée. Toucher le minimoa :
 * un câlin. Un objet gagné s'y fête (`UnlockCelebration`). `blowy://chemin` ouvre la séance s'il y en a une à faire.
 */
import { ApiError } from '@blowy/api-client';
import type { CareAction, Needs } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import {
  Banner,
  Button,
  CountChip,
  formBodyPose,
  haptic,
  HomeNightTemplate,
  ItemRow,
  Medallion,
  NightCard,
  PetHomeSkeleton,
  SheetTemplate,
  Skeleton,
  speciesRing,
  StarGainChip,
  Stack,
  StreakHead,
  type StreakDayState,
  StreakWeeks,
  Text,
  TodayCard,
  Typo,
} from '@blowy/ui';
import { useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ScreenMotion } from '@/core';
import { SESSION_SIZE } from '@/features/chemin';
import { homeState, usePetPlay } from '@/features/home';
import { errorText } from '@/features/links';
import { usePushIntroOnce, usePushPermission } from '@/features/notifications';
import { careAvailable, useCareMode, useLivePet, usePetSleep, useUnlocks } from '@/features/pet';
import { useEncounters } from '@/features/encounters';
import { useDailySeance, useRetrySkips, useSeanceResults, useSetAside, visiblePeople } from '@/features/seance';
import { useBlocks } from '@/features/safety';
import { plans as plansText } from '@/locales/plans';
import { UnlockCelebration } from '@/features/pet/UnlockCelebration';
import { accueil as t } from '@/locales/accueil';
import { autour } from '@/locales/autour';
import { common } from '@/locales/common';
import { etoiles } from '@/locales/etoiles';
import { careLabel } from '@/locales/content';
import { useMe } from '@/features/me';

/** D'où part l'étoile du gain (pt, depuis l'étoile de la pastille) : le cœur du minimoa de W-Soin. */
const GAIN_FROM = { x: -108, y: 197 };

/** Le besoin que comble chaque geste (le gain « + 10 » de W-Soin). */
const NEED_OF: Record<CareAction, keyof Needs> = { feed: 'hunger', play: 'mood', nap: 'energy', cuddle: 'mood' };
/** La pose du minimoa pendant un geste (W-Soin : il mange, joue, dort). */
const POSE_OF: Record<CareAction, 'mange' | 'joue' | 'dodo' | 'joie'> = { feed: 'mange', play: 'joue', nap: 'dodo', cuddle: 'joie' };
/** Après le dernier geste, l'accueil reprend sa forme de repos. */
/** W-Soin : on revient à l'accueil après 8 s sans geste (chaque geste relance l'attente). */
const CARE_MS = 8_000;
/** Sans geste ni toucher, il s'endort au repos (le jour seulement, `usePetSleep`). */
const DISCS: readonly { action: 'feed' | 'play' | 'nap'; icon: 'bol' | 'balle' | 'lune' }[] = [
  { action: 'feed', icon: 'bol' },
  { action: 'play', icon: 'balle' },
  { action: 'nap', icon: 'lune' },
];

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
  const unlocksWaiting = useUnlocks((st) => st.queue.length > 0);
  const push = usePushPermission();

  const me = useMe();
  // État « S'occuper » (W-Soin) : le dernier geste, les besoins juste avant, et le gain lu dans la réponse du serveur.
  const [care, setCare] = useState<{ action: CareAction; before: Needs; at: number } | null>(null);
  // W-Soin « + 10 » : les étoiles que ce geste a rapportées (réponse du serveur : 10 au premier geste de ce type du jour, sinon 0).
  const gain = care && play.care.isSuccess && play.care.data ? (play.care.data.starsEarned ?? 0) : 0;
  useEffect(() => {
    if (!care) return;
    const id = setTimeout(() => setCare(null), CARE_MS);
    return () => clearTimeout(id);
  }, [care]);
  useEffect(() => {
    if (!focused) setCare(null);
  }, [focused]);
  const setCareMode = useCareMode((st) => st.set);
  useEffect(() => {
    setCareMode(care !== null);
    return () => setCareMode(false);
  }, [care, setCareMode]);
  // Il s'endort au repos (le jour), se réveille au premier geste ou au toucher.
  const touched = useRef(Date.now());
  useEffect(() => {
    if (sleep.sleepAfter === null || asleep || care) return;
    const id = setTimeout(() => setAsleep(true), Math.max(0, sleep.sleepAfter - (Date.now() - touched.current)));
    return () => clearTimeout(id);
  }, [sleep.sleepAfter, asleep, care]);
  const wake = () => {
    touched.current = Date.now();
    setAsleep(false);
  };

  const cm = chemin.data;
  // « Ta personne du jour » : la fin de séance que l'API garde pour la journée (D11), sinon celle de cet appareil.
  const stored = useSeanceResults((r) => (cm?.day ? r.results[cm.day]?.people : undefined));
  const setAside = useSetAside();
  useRetrySkips();
  const blocked = new Set((useBlocks().data ?? []).map((b) => b.userId));
  const todayPeople = visiblePeople((cm?.state === 'done' ? cm.result?.people : undefined) ?? stored, cm?.day, setAside, blocked);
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

  if (!p) {
    return (
      <ScreenMotion>
        <NightCard style={{ margin: 16, marginTop: 120 }}>
          {pet.isPending ? (
            <PetHomeSkeleton />
          ) : (
            <Banner tone="error" title={t.loadError} text={t.loadErrorText} actionLabel={t.retry} onAction={() => void pet.refetch()} />
          )}
        </NightCard>
      </ScreenMotion>
    );
  }

  const streakDays = cm?.streak?.current ?? 0;
  const week = cm?.streak?.week ?? [];
  // Le jour de la séance (serveur), pas l'horloge du téléphone.
  const todayIdx = cm?.day ? (new Date(`${cm.day}T12:00:00Z`).getUTCDay() + 6) % 7 : (new Date().getDay() + 6) % 7;
  const ch = plansText.chaleur;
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
  const careError = play.care.isError && !(play.care.error instanceof ApiError && play.care.error.code === 'already_done');
  const available = careAvailable(p.needs);
  const doCare = (action: CareAction) => {
    wake();
    if (!available[action]) {
      play.onRefused(action);
      return;
    }
    setCare({ action, before: p.needs, at: Date.now() });
    play.onCare(action);
  };
  const onHero = () => {
    wake();
    play.onPetPress();
  };
  const cares = DISCS.map((d) => ({
    key: d.action,
    icon: d.icon,
    label: t.tiles[d.action] ?? d.action,
    accessibilityLabel: t.careA11y[d.action](p.name),
    onPress: () => doCare(d.action),
    selected: care?.action === d.action,
  }));
  const careMode = care !== null;
  const totalStars = me.data?.stars;
  const chip = careMode ? (
    // W-Soin : l'étoile du gain part du minimoa et se pose dans la pastille « + 10 » (rejouée à chaque soin) ; sinon tes
    // étoiles en tout (`Me.stars`).
    gain > 0 ? (
      <StarGainChip key={care.at} label={t.gain(gain)} accessibilityLabel={etoiles.bilan.a11y(gain)} from={GAIN_FROM} onImpact={() => haptic('success')} />
    ) : totalStars !== undefined ? (
      <CountChip icon="etoile" label={String(totalStars)} accessibilityLabel={etoiles.bilan.total(totalStars)} />
    ) : null
  ) : streakDays >= 1 ? (
    <CountChip icon="flamme" label={t.streakChip(streakDays)} accessibilityLabel={t.streakA11y(streakDays)} onPress={() => setSerie(true)} />
  ) : null;
  const pose = asleep ? 'dodo' : careMode ? POSE_OF[care.action] : formBodyPose(p.form);
  const pct = (v: number) => `${Math.round(Math.max(0, Math.min(100, v)))} %`;

  return (
    <ScreenMotion>
      <HomeNightTemplate
        mode={careMode ? 'care' : 'home'}
        kicker={careMode ? t.careKicker : t.homeKicker}
        name={p.name}
        chip={chip}
        species={p.species}
        outfit={p.outfit}
        pose={pose}
        heroLabel={asleep ? t.wakeA11y(p.name) : t.petA11yCuddle(p.name)}
        onHeroPress={onHero}
        bubble={speech}
        cares={
          careMode
            ? [
                ...cares,
                { key: 'dress', icon: 'couronne', label: t.dress, accessibilityLabel: t.careA11y.dress(p.name), onPress: () => router.push('/pet/garde-robe') },
              ]
            : cares
        }
        gauges={[
          { key: 'hunger', label: t.gauges.hunger, value: p.needs.hunger, percent: pct(p.needs.hunger), tint: kit.lime },
          { key: 'mood', label: t.gauges.mood, value: p.needs.mood, percent: pct(p.needs.mood), tint: kit.violet },
          { key: 'energy', label: t.gauges.energy, value: p.needs.energy, percent: pct(p.needs.energy), tint: kit.or },
        ]}
      >
        {careError ? <Banner tone="error" text={errorText(play.care.error, t.careError)} onClose={() => play.care.reset()} /> : null}
        {state.seance === null ? (
          chemin.isError ? (
            <Banner tone="info" text={t.seanceError} actionLabel={t.retry} onAction={() => void chemin.refetch()} />
          ) : (
            <Skeleton height={76} radius="lg" />
          )
        ) : state.seance === 'todo' ? (
          <TodayCard title={t.seanceQuestions(SESSION_SIZE)} line={t.seanceLine} actionLabel={t.answer} onAction={openSeance} />
        ) : (
          <TodayCard
            title={t.seanceQuestions(SESSION_SIZE)}
            line={streakDays >= 1 ? t.streak(streakDays) : null}
            right={
              <Typo size={13} weight={700} color={kit.jaune}>
                {t.seanceDone}
              </Typo>
            }
          />
        )}
        {person ? (
          <NightCard>
            <ItemRow
              left={<Medallion species={person.suggestion.user.pet.species} outfit={person.suggestion.user.pet.outfit} size={56} ring={speciesRing[person.suggestion.user.pet.species]} />}
              title={autour.home.kicker}
              subtitle={ch.presentTitle(p.name, person.suggestion.user.displayName)}
              chevron
              onPress={() => router.push({ pathname: '/presente/[userId]', params: { userId: person.suggestion.user.id } })}
              accessibilityLabel={ch.presentA11y(p.name, person.suggestion.user.displayName, person.together.points[0] ?? person.line)}
            />
          </NightCard>
        ) : introduced ? (
          <NightCard>
            <ItemRow
              left={<Medallion species={introduced.user.pet.species} outfit={introduced.user.pet.outfit} size={56} ring={speciesRing[introduced.user.pet.species]} />}
              title={autour.home.kicker}
              subtitle={autour.home.title(p.name, introduced.user.displayName)}
              chevron
              onPress={() => router.push({ pathname: '/rencontre/[userId]', params: { userId: introduced.user.id } })}
              accessibilityLabel={autour.home.a11y(p.name, introduced.user.displayName, introduced.explanation.common[0]?.text ?? introduced.intro)}
            />
          </NightCard>
        ) : null}
      </HomeNightTemplate>
      {/* Feuille Série : trois semaines (D12), sinon la semaine en cours. */}
      <SheetTemplate
        visible={serie}
        onClose={() => setSerie(false)}
        closeLabel={common.close}
        header={<StreakHead count={streakDays} label={ch.streakDays(streakDays)} closeLabel={common.close} onClose={() => setSerie(false)} />}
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
      {/* Un objet gagné se fête ici, une feuille à la fois (W-B4). */}
      <UnlockCelebration />
    </ScreenMotion>
  );
}
