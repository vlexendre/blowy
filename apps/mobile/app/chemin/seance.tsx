/**
 * La séance du jour (W-B5, docs/adr/0001-plans.md C2) : les 5 mêmes questions pour tout le monde (`GET /v1/seance`),
 * une par écran, au gabarit de W-B5 : le minimoa sur son halo, la question en capitales, les réponses en pilules, la
 * mention en bas ; le choix fait avancer (une question servie en curseur se valide). À la fin, toutes les réponses partent en une fois (idempotent), puis la fin de
 * séance (`/chemin/fin?day=…`, un seul écran : le plan de ce soir). Tout le contenu vient du serveur.
 */
import { ApiError } from '@blowy/api-client';
import { AnswerSlider, Banner, EmptyState, QuestionTemplate, ScreenTemplate, SeanceBar, Skeleton, Stack, useReducedMotion } from '@blowy/ui';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';

import type { Me } from '@blowy/contract';
import { STARS_PER_ANSWER } from '@blowy/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useBilan } from '@/features/bilan';
import { keys, ScreenMotion } from '@/core';
import { trackChemin } from '@/features/analytics';
import { type AnswerPick, answerQuestion, currentQuestionId, type SeanceProgress, seanceDone, startSeance } from '@/features/chemin';
import { dailyAnswersBody, handledCount, useAnswerDaily, useDailySeance } from '@/features/seance';
import { errorText } from '@/features/links';
import { usePet } from '@/features/pet';
import { goBack } from '@/features/session';
import { chemin } from '@/locales/chemin';
import { common } from '@/locales/common';

const t = chemin.seance;

export default function Seance() {
  const query = useDailySeance();
  const pet = usePet();
  const answer = useAnswerDaily();
  const qc = useQueryClient();
  const [progress, setProgress] = useState<SeanceProgress | null>(null);
  const [draft, setDraft] = useState<AnswerPick | null>(null);
  const reduced = useReducedMotion();
  // Avance automatique 1,3 s après un choix (§9.12), sauf avec VoiceOver ou « Réduire les animations ».
  const [screenReader, setScreenReader] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => sub.remove();
  }, []);
  const autoNext = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (autoNext.current) clearTimeout(autoNext.current);
  }, []);
  const started = useRef<string | null>(null);
  const startedAt = useRef<number>(Date.now());
  const daily = query.data ?? null;
  // Rien à servir (catalogue vide) : l'écran le dit ; séance déjà faite : la fin de séance directement.
  const session = daily && daily.questions.length > 0 ? { id: daily.day, ...daily } : null;
  const close = () => goBack('/(tabs)/pet');

  // Une nouvelle séance : la file des questions, et « Seance Started » une fois.
  useEffect(() => {
    if (!session || started.current === session.id) return;
    started.current = session.id;
    startedAt.current = Date.now();
    setProgress(startSeance(session));
    setDraft(null);
    if (session.state === 'todo') trackChemin('Seance Started', { unit: session.title, slot: 'daily', review: false });
  }, [session]);

  const send = (p: SeanceProgress) => {
    if (!session) return;
    answer.mutate(dailyAnswersBody(session, p), {
      onSuccess: (res) => {
        if (!res.alreadyRecorded) trackChemin('Seance Completed', { unit: session.title, answers: Object.keys(p.answers).length, slot: 'daily' });
        // Séance finie : le bilan des réponses (W-B5b, étoiles et axes du serveur), puis la fin de séance.
        const fin = `/chemin/fin?day=${res.day}`;
        if (!res.alreadyRecorded && res.vision && res.starsEarned !== undefined) {
          // Réponses enregistrées par le serveur (« je passe » exclu) : ses étoiles, 3 par réponse.
          const answered = Math.round(res.starsEarned / STARS_PER_ANSWER);
          // Le total d'avant (`Me.stars`, relu ensuite) et le nouveau : le compteur roule de l'un à l'autre.
          const from = qc.getQueryData<Me>(keys.me)?.stars;
          useBilan.getState().set({ answers: answered, stars: res.starsEarned, before: res.vision.before, after: res.vision.after, total: from === undefined ? null : { from, to: from + res.starsEarned }, next: fin });
          void qc.invalidateQueries({ queryKey: keys.me });
          router.replace('/bilan');
        } else router.replace({ pathname: '/chemin/fin', params: { day: res.day } });
      },
    });
  };

  // Séance déjà faite (rouverte) : le serveur rend le même résultat sans regarder les réponses.
  useEffect(() => {
    if (session?.state !== 'done' || answer.isPending || answer.isSuccess) return;
    answer.mutate(dailyAnswersBody(session, { answers: {} }), { onSuccess: (res) => router.replace({ pathname: '/chemin/fin', params: { day: res.day } }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.state, session?.day]);

  // ── Chargement, erreur, rien à faire ────────────────────────────────────────
  if (!query.data || !pet.data || (session && !progress)) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={<SeanceBar step={0} total={5} onClose={close} closeLabel={t.close} accessibilityLabel={t.progress(0, 5)} />}>
          {query.isError ? (
            <EmptyState peek species={pet.data?.pet.species ?? 'nino'} mood="triste" title={t.loadErrorTitle} text={t.loadErrorText} actionLabel={t.retry} onAction={() => void query.refetch()} />
          ) : (
            <Stack top={16} gap={12}>
              <Skeleton height={90} radius="lg" />
              <Skeleton height={76} radius="lg" />
              <Skeleton height={76} radius="lg" />
              <Skeleton height={76} radius="lg" />
            </Stack>
          )}
        </ScreenTemplate>
      </ScreenMotion>
    );
  }
  const p = pet.data.pet;
  if (!session || !progress) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={<SeanceBar step={0} total={5} onClose={close} closeLabel={t.close} accessibilityLabel={t.progress(0, 5)} />}>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyState
              peek
              species={p.species}
              mood="dodo"
              title={t.nothingTitle}
              text={t.loadErrorText}
              actionLabel={t.backHome}
              onAction={close}
            />
          </View>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const total = session.questions.length;
  const done = handledCount(progress);
  const id = currentQuestionId(progress);
  const q = session.questions.find((x) => x.id === id) ?? session.questions[session.questions.length - 1];
  if (!q) return null;

  const validate = (pickNow?: AnswerPick) => {
    const chosen = pickNow ?? draft;
    if (autoNext.current) clearTimeout(autoNext.current);
    autoNext.current = null;
    if (!chosen || answer.isPending) return;
    const next = answerQuestion(progress, q.id, chosen);
    setProgress(next);
    setDraft(null);
    if (seanceDone(next)) send(next);
  };
  // W-B5 n'a pas de bouton : un choix fait avancer (1,3 s pour voir la réponse cerclée ; tout de suite avec VoiceOver
  // ou « Réduire les animations »). Un curseur, lui, se valide.
  const pick = (next: AnswerPick, auto: boolean) => {
    setDraft(next);
    if (autoNext.current) clearTimeout(autoNext.current);
    autoNext.current = auto ? setTimeout(() => validate(next), reduced || screenReader ? 350 : 1300) : null;
  };
  const slider = q.format === 'slider' && q.slider ? q.slider : null;
  const sliderValue = draft && 'value' in draft ? draft.value : null;
  const sendFailed = answer.isError && !(answer.error instanceof ApiError && answer.error.code === 'not_found');
  const step = Math.min(done + 1, total);

  return (
    <ScreenMotion>
      <QuestionTemplate
        onBack={close}
        backLabel={t.close}
        segments={{ done: step, total, label: t.progress(step, total) }}
        species={p.species}
        heroLabel={p.name}
        question={q.text}
        questionKey={q.id}
        answers={slider ? [] : q.options.map((o) => ({ key: o.id, label: o.label }))}
        selected={draft && 'optionId' in draft ? draft.optionId : null}
        onSelect={(optionId) => pick({ optionId }, true)}
        disabled={answer.isPending}
        note={t.footnote(step, total)}
        extra={
          <>
            {slider ? (
              <AnswerSlider
                low={{ label: q.options[0]?.label ?? '' }}
                high={{ label: q.options[1]?.label ?? '' }}
                value={sliderValue}
                start={slider.start}
                onChange={(value) => pick({ value }, false)}
                accessibilityLabel={t.sliderA11y(q.text)}
                valueText={t.sliderValue}
              />
            ) : null}
            {sendFailed ? <Banner tone="error" text={errorText(answer.error, t.sendError)} /> : null}
            {answer.isError && answer.error instanceof ApiError && answer.error.code === 'not_found' ? <Banner tone="info" text={common.errorTitle} actionLabel={t.backHome} onAction={close} /> : null}
          </>
        }
        action={
          sendFailed
            ? { label: t.retry, onPress: () => send(progress), loading: answer.isPending }
            : slider
              ? { label: done + 1 >= total ? t.finish : t.validate, onPress: () => validate(), disabled: sliderValue === null, loading: answer.isPending }
              : null
        }
      />
    </ScreenMotion>
  );
}
