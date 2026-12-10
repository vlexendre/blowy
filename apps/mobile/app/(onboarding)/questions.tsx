/**
 * Les cinq questions de l'inscription (V7-Questions, « ta première séance ») : une carte par question, en pile ; le
 * minimoa pose la question et réagit au choix. Avance d'elle-même 1,3 s après un choix, sauf avec VoiceOver ou
 * « Réduire les animations » (bouton « Continuer ») ; un toucher sur « Continuer » avance tout de suite ; le retour
 * rend la réponse modifiable. Les textes sont ceux du serveur (`packages/content`), dans la langue de l'app.
 */
import type { TastesAnswers } from '@blowy/contract';
import { TASTE_QUESTIONS } from '@blowy/domain';
import { plansText } from '@blowy/content';
import { OnboardingTemplate, type ObjetName, TasteCard, useReducedMotion } from '@blowy/ui';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { ScreenMotion } from '@/core';
import { progressAt, useDraft, useDraftGate, useStep } from '@/features/onboarding';
import { useScreenReader } from '@/features/plans/useScreenReader';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';
import { getLocale } from '@/locales/runtime';

type Key = keyof TastesAnswers;
const KEYS = Object.keys(TASTE_QUESTIONS) as Key[];
/** L'objet de chaque choix (§9.16). */
const OBJET: Record<string, ObjetName> = {
  verre: 'verre',
  activite: 'de',
  lance: 'cotillon',
  ecoute: 'cafe',
  par_coeur: 'punaise',
  arrive: 'plan',
  tout_savoir: 'lunettes-vue',
  sortie: 'nuage',
  tot: 'lune',
  on_verra: 'disco',
};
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
  const pick = (choice: string) => {
    set({ tastes: { ...useDraft.getState().tastes, [key]: choice } });
    if (timer.current) clearTimeout(timer.current);
    // Avance seule, sauf VoiceOver ou « Réduire les animations » : le bouton « Continuer » reste.
    timer.current = reduced || reader ? null : setTimeout(next, AUTO_MS);
  };
  const back = () => {
    if (timer.current) clearTimeout(timer.current);
    if (index > 0) setIndex(index - 1);
    else goBack('/(onboarding)/craft');
  };
  const choices = (Object.entries(text.choices) as [string, { label: string; hint: string }][]).map(([k, c]) => ({ key: k, label: c.label, hint: c.hint, objet: OBJET[k] ?? 'etoile' }));

  return (
    <ScreenMotion>
      <OnboardingTemplate
        {...progressAt('questions', index)}
        onBack={back}
        backLabel={common.back}
        kicker={t.kicker(index + 1, KEYS.length)}
        primaryLabel={t.next}
        primaryDisabled={!selected}
        onPrimary={next}
      >
        <TasteCard
          cardKey={key}
          question={text.text}
          choices={choices}
          selected={selected}
          onSelect={pick}
          pet={{ species }}
          reaction={selected ? (t.reactions[selected] ?? null) : null}
        />
      </OnboardingTemplate>
    </ScreenMotion>
  );
}
