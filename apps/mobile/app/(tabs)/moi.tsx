/**
 * Onglet Moi (V7-Moi) : ta photo et ton prénom (roue → réglages) ; « La question de Nino » quand l'API en pose une ;
 * « Ce que Nino sait de toi » (`api.seance.known` : tes réponses, ta façon de t'occuper de lui ; « Modifier » ;
 * « Tout effacer » après une confirmation destructive) ; puis une liste courte : tes habitudes, le mode discret,
 * Minimoa+. Ni type, ni compteurs, ni jauges, ni « 3 mots » (§3.14). Aucun jaune.
 */
import { space } from '@blowy/tokens';
import { Appear, Banner, IconButton, KnownCard, MeHead, NinoQuestionCard, SettingsSection, Skeleton, Stagger, TabTemplate, announce, color } from '@blowy/ui';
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
import { accueil } from '@/locales/accueil';
import { isEvening } from '@/features/home';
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
      <TabTemplate refreshControl={refresh} gutter={16} gap={20} top={6} wash={m.pet.species}>
        <Stagger onceKey="moi-v7" step={55}>
          <MeHead
            key="head"
            uri={m.avatarUrl}
            name={m.displayName}
            greeting={accueil.greet(isEvening(), m.displayName)}
            right={<IconButton label={t.settings} glyph="gear" onPress={() => router.push('/moi/reglages')} />}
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
              note={k.intro}
              resetLabel={k.tastes.length || k.care.length ? t.reset : undefined}
              onReset={confirmReset}
              resetDisabled={forget.isPending}
            />
          ) : known.isPending ? (
            <Skeleton key="known" height={200} radius="lg" />
          ) : null}

          <SettingsSection
            key="rows"
            rows={[
              {
                key: 'habits',
                title: habitudes.habits.row,
                subtitle: h ? habitudes.habits.rowSub(h.habits.length, h.limit) : undefined,
                chevron: true,
                onPress: () => router.push('/pet/habitudes'),
              },
              {
                key: 'discreet',
                title: moi.tab.rows.discreet.title,
                subtitle: t.discreet(petName, m.identity.discreet),
                switchValue: m.identity.discreet,
                onSwitchChange: (on: boolean) => discreet.mutate(on),
                disabled: discreet.isPending,
              },
              { key: 'plus', title: t.plus, subtitle: m.plus ? t.plusMember : autour.plusRow, chevron: true, onPress: () => openPlus('generic') },
            ]}
          />
        </Stagger>
        {discreet.isError ? <Banner tone="error" text={moi.tab.discreetError} onClose={() => discreet.reset()} closeLabel={common.close} /> : null}
        {forget.isError ? <Banner tone="error" text={t.resetError} onClose={() => forget.reset()} closeLabel={common.close} /> : null}
        {answer.isError ? <Appear key="answer-error"><Banner tone="error" text={t.tastesError} onClose={() => answer.reset()} closeLabel={common.close} /></Appear> : null}
      </TabTemplate>
    </ScreenMotion>
  );
}
