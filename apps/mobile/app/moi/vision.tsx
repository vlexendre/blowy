/**
 * Ta vision, depuis Moi (ligne « Ta vision » de W-B7) : les cinq axes au gabarit de W-A4, puis ce qui vivait sur Moi
 * avant la maquette : « La question de Nino » quand l'API en pose une, et « Ce que Nino sait de toi » (tes réponses →
 * `/moi/gouts`, ta façon de t'occuper de lui ; « Tout effacer » après confirmation). « Repasser le test » en bas.
 */
import { Appear, Banner, CtaButton, KnownCard, ListTemplate, NinoQuestionCard, Skeleton, Typo, VisionAxesCard, announce } from '@blowy/ui';
import { kit } from '@blowy/tokens';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { ScreenMotion } from '@/core';
import { lowerFirst } from '@/features/onboarding';
import { useMe } from '@/features/me';
import { useVision } from '@/features/habits';
import { goBack } from '@/features/session';
import { useAnswerTastes, useForgetKnown, useKnown, useTastes } from '@/features/tastes';
import { common } from '@/locales/common';
import { moiNuit as nuit } from '@/locales/moi-nuit';
import { plans } from '@/locales/plans';
import { visionTest as vt } from '@/locales/vision-test';

const t = plans.moi;

export default function MaVision() {
  const me = useMe();
  const vision = useVision();
  const known = useKnown();
  const tastes = useTastes();
  const answer = useAnswerTastes();
  const forget = useForgetKnown();
  // La question du jour : « Passer » la range pour cette visite ; répondue, « Noté. » reste jusqu'au prochain retour.
  const [skipped, setSkipped] = useState<string | null>(null);
  const [answered, setAnswered] = useState<string | null>(null);
  const m = me.data;
  const petName = m?.pet.name ?? common.speciesNames.nino;
  const daily = tastes.data?.daily ?? null;
  const k = known.data;
  const axes = (m?.visionTestDone ? (vision.data?.axes ?? []) : []).map((a) => ({
    key: a.axis,
    name: a.name,
    low: a.lowLabel,
    high: a.highLabel,
    value: a.value,
    accessibilityLabel: a.value < -19 ? vt.dotA11y(a.name, lowerFirst(a.lowLabel)) : a.value > 19 ? vt.dotA11y(a.name, lowerFirst(a.highLabel)) : vt.between(a.name),
  }));

  const confirmReset = () =>
    Alert.alert(t.resetTitle, t.resetText(petName), [
      { text: t.cancel, style: 'cancel' },
      { text: t.resetConfirm, style: 'destructive', onPress: () => forget.mutate(undefined, { onSuccess: () => announce(t.resetDone) }) },
    ]);

  return (
    <ScreenMotion>
      <ListTemplate title={nuit.visionPage.title} onBack={() => goBack('/(tabs)/moi')} backLabel={common.back} flowBottom={60}>
        {axes.length ? (
          <VisionAxesCard axes={axes} />
        ) : vision.isPending && m?.visionTestDone ? (
          <Skeleton height={300} radius="lg" />
        ) : (
          <Typo size={15} color={kit.texte2} style={{ marginHorizontal: 8 }}>
            {nuit.visionPage.empty}
          </Typo>
        )}
        {m && daily && skipped !== daily.id ? (
          <NinoQuestionCard
            pet={m.pet}
            kicker={t.question(petName)}
            question={daily.text}
            choices={daily.choices.map((c) => ({ key: c.id, label: c.label }))}
            onChoose={(choice) => answer.mutate({ answers: [{ questionId: daily.id, choice }] }, { onSuccess: () => (setAnswered(daily.id), announce(t.noted)) })}
            skipLabel={t.skip}
            onSkip={() => setSkipped(daily.id)}
            done={answered === daily.id ? t.noted : null}
            busy={answer.isPending}
          />
        ) : null}
        {k ? (
          <KnownCard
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
          <Skeleton height={200} radius="lg" />
        ) : null}
        {forget.isError ? <Banner tone="error" text={t.resetError} onClose={() => forget.reset()} closeLabel={common.close} /> : null}
        {answer.isError ? (
          <Appear key="answer-error">
            <Banner tone="error" text={t.tastesError} onClose={() => answer.reset()} closeLabel={common.close} />
          </Appear>
        ) : null}
        <CtaButton label={m?.visionTestDone ? nuit.visionPage.retake : nuit.vision.todo} tone="outline" onPress={() => router.push('/vision-test')} />
      </ListTemplate>
    </ScreenMotion>
  );
}
