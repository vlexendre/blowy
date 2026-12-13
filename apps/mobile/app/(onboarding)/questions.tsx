/**
 * Les cinq questions de l'inscription, au gabarit de W-A3 : le minimoa sur son halo, la question en capitales, les
 * réponses en pilules, « Il n’y a pas de bonne réponse. ». Le choix fait avancer ; le retour rend la réponse
 * modifiable. Les textes sont ceux du serveur (`packages/content`), dans la langue de l'app.
 */
import type { TastesAnswers } from '@blowy/contract';
import { TASTE_QUESTIONS } from '@blowy/domain';
import { plansText } from '@blowy/content';
import { QuestionTemplate, useReducedMotion } from '@blowy/ui';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { ScreenMotion, useScreenReader } from '@/core';
import { SEGMENTS, segmentsAt, useDraft, useDraftGate, useStep } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';
import { getLocale } from '@/locales/runtime';

type Key = keyof TastesAnswers;
const KEYS = Object.keys(TASTE_QUESTIONS) as Key[];
const AUTO_MS = 1300;

export default function Questions() {
  const gate = useDraftGate();
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <QuestionsStep />;
}

function QuestionsStep() {
  useStep('questions');
  const tastes = useDraft((d) => d.tastes) ?? {};
  const species = useDraft((d) => d.species);
  const set = useDraft((d) => d.set);
  const reduced = useReducedMotion();
  const reader = useScreenReader();
  // La première question sans réponse (reprise), sinon la dernière.
  const [index, setIndex] = useState(() => {
    const first = KEYS.findIndex((k) => !tastes[k]);
    return first === -1 ? KEYS.length - 1 : first;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const key = KEYS[index] ?? KEYS[0]!;
  const text = plansText.in(getLocale()).tastes[key];
  const selected = tastes[key] ?? null;
  const t = onboarding.questions;

  const next = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!useDraft.getState().tastes?.[key]) return;
    if (index < KEYS.length - 1) setIndex(index + 1);
    else router.push('/(onboarding)/prenom');
  };
  // Le choix fait avancer (W-A3 n'a pas de bouton) : 1,3 s pour voir la réponse cerclée, tout de suite avec VoiceOver
  // ou « Réduire les animations ». Le retour rend la réponse modifiable.
  const pick = (choice: string) => {
    set({ tastes: { ...useDraft.getState().tastes, [key]: choice } });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(next, reduced || reader ? 350 : AUTO_MS);
  };
  const back = () => {
    if (timer.current) clearTimeout(timer.current);
    if (index > 0) setIndex(index - 1);
    else goBack('/(onboarding)/craft');
  };
  const answers = (Object.entries(text.choices) as [string, { label: string; hint: string }][]).map(([k, c]) => ({ key: k, label: c.label }));
  const done = segmentsAt('questions', index, KEYS.length);

  return (
    <ScreenMotion>
      <QuestionTemplate
        onBack={back}
        backLabel={common.back}
        segments={{ done, total: SEGMENTS, label: onboarding.craft.segments(done, SEGMENTS) }}
        counter={t.kicker(index + 1, KEYS.length)}
        species={species}
        question={text.text}
        questionKey={key}
        answers={answers}
        selected={selected}
        onSelect={pick}
        note={t.note}
      />
    </ScreenMotion>
  );
}
