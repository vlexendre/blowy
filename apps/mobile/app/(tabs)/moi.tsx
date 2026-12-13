/**
 * Onglet Moi (W-B7) : ton minimoa en médaillon, ton prénom, depuis quand vous êtes ensemble, trois chiffres (liens,
 * jours d'affilée, objets), les lignes à objet de verre (ta vision, garde-robe, habitudes, Minimoa+, réglages) ; puis « La question de Nino » quand l'API en pose une ;
 * « Ce que Nino sait de toi » (`api.seance.known` : tes réponses, ta façon de t'occuper de lui ; « Modifier » ;
 * « Tout effacer » après une confirmation destructive) ; puis une liste courte : tes habitudes, le mode discret,
 * Minimoa+. Ni type, ni compteurs, ni jauges, ni « 3 mots » (§3.14). Aucun jaune.
 */
import { space } from '@blowy/tokens';
import { Appear, Banner, KnownCard, MeHero, NinoQuestionCard, SettingsSection, Skeleton, Stagger, TabTemplate, Verre, announce, color } from '@blowy/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, RefreshControl, View } from 'react-native';

import { ScreenMotion } from '@/core';
import { useMe } from '@/features/me';
import { useDiscreet } from '@/features/map';
import { useHabits } from '@/features/habits';
import { useAnswerTastes, useForgetKnown, useKnown, useTastes } from '@/features/tastes';
import { openPlus } from '@/features/plus';
import { common } from '@/locales/common';
import { moi } from '@/locales/moi';
import { plans } from '@/locales/plans';
import { moiNuit as nuit } from '@/locales/moi-nuit';
import { useLinks } from '@/features/links';
import { useWardrobe } from '@/features/pet';
import { useDailySeance } from '@/features/seance';
import { autour } from '@/locales/autour';
import { habitudes } from '@/locales/habitudes';

const t = plans.moi;

export default function Moi() {
  const me = useMe();
  const known = useKnown();
  const tastes = useTastes();
  const answer = useAnswerTastes();
  const forget = useForgetKnown();
  const habits = useHabits();
  const discreet = useDiscreet();
  const links = useLinks();
  const seance = useDailySeance();
  const wardrobe = useWardrobe();
  // La question du jour : « Passer » la range pour cette visite ; répondue, « Noté. » reste jusqu'au prochain retour.
  const [skipped, setSkipped] = useState<string | null>(null);
  const [answered, setAnswered] = useState<string | null>(null);

  const refresh = (
    <RefreshControl
      refreshing={me.isRefetching}
      tintColor={color.white}
      onRefresh={() => {
        void me.refetch();
        void known.refetch();
        void tastes.refetch();
        void habits.refetch();
      }}
    />
  );

  if (!me.data) {
    return (
      <ScreenMotion>
        <TabTemplate gutter={16} gap={8} top={6}>
          {me.isError ? (
            <Banner tone="error" title={common.errorTitle} text={moi.tab.errorText} actionLabel={common.retry} onAction={() => void me.refetch()} />
          ) : (
            <View style={{ gap: space.md }} accessibilityLabel={common.loading}>
              <Skeleton height={56} radius="lg" />
              <Skeleton height={200} radius="lg" />
              <Skeleton height={112} radius="lg" />
            </View>
          )}
        </TabTemplate>
      </ScreenMotion>
    );
  }

  const m = me.data;
  const petName = m.pet.name;
  const daily = tastes.data?.daily ?? null;
  const showQuestion = daily && skipped !== daily.id;
  const k = known.data;
  const h = habits.data;
  // Les chiffres de la tête (W-B7) : de vraies données seulement (liens vivants, série du jour, objets à toi).
  const linkCount = links.data?.length ?? 0;
  const streak = seance.data?.streak ? seance.data.streak.current : null;
  const owned = (wardrobe.data?.items ?? []).filter((i) => i.state === 'owned').length;
  const daysTogether = Math.max(1, Math.floor((Date.now() - new Date(m.pet.bornAt).getTime()) / 86_400_000) + 1);

  const confirmReset = () =>
    Alert.alert(t.resetTitle, t.resetText(petName), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.resetConfirm,
        style: 'destructive',
        onPress: () => forget.mutate(undefined, { onSuccess: () => announce(t.resetDone) }),
      },
    ]);

  return (
    <ScreenMotion>
      <TabTemplate refreshControl={refresh} gutter={16} gap={12} top={6}>
        <Stagger onceKey="moi-v7" step={55}>
          <MeHero
            key="head"
            pet={{ species: m.pet.species, outfit: m.pet.outfit, name: petName }}
            title={m.displayName.toLocaleUpperCase()}
            subtitle={nuit.since(petName, daysTogether)}
            stats={[
              ...(links.data ? [{ key: 'links', value: linkCount, label: nuit.stats.links(linkCount), onPress: () => router.push('/(tabs)/chats') }] : []),
              ...(streak !== null ? [{ key: 'streak', value: streak, label: nuit.stats.streak, onPress: () => router.push('/pet/serie') }] : []),
              ...(wardrobe.data ? [{ key: 'items', value: owned, label: nuit.stats.items(owned), onPress: () => router.push('/pet/garde-robe') }] : []),
            ]}
          />

          <SettingsSection
            key="rows"
            rows={[
              {
                key: 'vision',
                left: <Verre name="etoile" size={36} />,
                title: nuit.vision.title,
                subtitle: m.visionTestDone ? nuit.vision.done : nuit.vision.todo,
                chevron: true,
                onPress: () => router.push('/vision-test'),
              },
              {
                key: 'wardrobe',
                left: <Verre name="couronne" size={36} />,
                title: nuit.wardrobe.title,
                subtitle: wardrobe.data ? nuit.wardrobe.sub(owned) : undefined,
                chevron: true,
                onPress: () => router.push('/pet/garde-robe'),
              },
              {
                key: 'habits',
                left: <Verre name="flamme" size={36} />,
                title: habitudes.habits.row,
                subtitle: h ? habitudes.habits.rowSub(h.habits.length, h.limit) : undefined,
                chevron: true,
                onPress: () => router.push('/pet/habitudes'),
              },
              { key: 'plus', left: <Verre name="cadenas" size={36} />, title: t.plus, subtitle: m.plus ? t.plusMember : autour.plusRow, chevron: true, onPress: () => openPlus('generic') },
              { key: 'settings', left: <Verre name="maison" size={36} />, title: nuit.settings.title, subtitle: nuit.settings.sub, chevron: true, onPress: () => router.push('/moi/reglages') },
            ]}
          />

          {showQuestion ? (
            <NinoQuestionCard
              key="question"
              pet={m.pet}
              kicker={t.question(petName)}
              question={daily.text}
              choices={daily.choices.map((c) => ({ key: c.id, label: c.label }))}
              onChoose={(choice) =>
                answer.mutate({ answers: [{ questionId: daily.id, choice }] }, { onSuccess: () => (setAnswered(daily.id), announce(t.noted)) })
              }
              skipLabel={t.skip}
              onSkip={() => setSkipped(daily.id)}
              done={answered === daily.id ? t.noted : null}
              busy={answer.isPending}
            />
          ) : null}

          {k ? (
            <KnownCard
              key="known"
              title={t.knownTitle(petName)}
              sections={[
                { key: 'tastes', label: t.answers, chips: k.tastes, empty: t.answersEmpty, actionLabel: t.edit, onAction: () => router.push('/moi/gouts') },
                // Les soins : seulement quand Nino sait (une semaine de soins), sinon la phrase de l'API.
                { key: 'care', label: t.care, chips: k.careKnown ? k.care : [], empty: k.careNote },
              ]}
              note={t.knownNote(petName)}
              resetLabel={k.tastes.length || k.care.length ? t.reset : undefined}
              onReset={confirmReset}
              resetDisabled={forget.isPending}
            />
          ) : known.isPending ? (
            <Skeleton key="known" height={200} radius="lg" />
          ) : null}

        </Stagger>
        {discreet.isError ? <Banner tone="error" text={moi.tab.discreetError} onClose={() => discreet.reset()} closeLabel={common.close} /> : null}
        {forget.isError ? <Banner tone="error" text={t.resetError} onClose={() => forget.reset()} closeLabel={common.close} /> : null}
        {answer.isError ? <Appear key="answer-error"><Banner tone="error" text={t.tastesError} onClose={() => answer.reset()} closeLabel={common.close} /></Appear> : null}
      </TabTemplate>
    </ScreenMotion>
  );
}
