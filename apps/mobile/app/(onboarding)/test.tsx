/**
 * Inscription · le test de vision (W-A3), juste après le choix du minimoa : 12 situations, la carte « Ta vision se
 * précise » qui bouge à chaque réponse (le calcul de la vision sur ces réponses, la seule source avant le compte).
 * Les réponses vivent dans le brouillon (reprise possible) et partent avec l'inscription. Puis le bilan (W-B5b) et
 * « Ta vision » (W-A4).
 */
import { STARS_PER_ANSWER } from '@blowy/domain';
import { Redirect, router } from 'expo-router';

import { ScreenMotion } from '@/core';
import { useBilan, ZERO_CONFIDENCES } from '@/features/bilan';
import { useDraft, useDraftGate, useStep } from '@/features/onboarding';
import { VisionTestFlow } from '@/features/onboarding/VisionTestFlow';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';

export default function OnboardingTest() {
  const gate = useDraftGate();
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <TestStep />;
}

function TestStep() {
  useStep('test');
  const species = useDraft((d) => d.species);
  const petName = useDraft((d) => d.petName) || common.speciesNames[species];
  const initial = useDraft.getState().visionAnswers;
  return (
    <ScreenMotion>
      <VisionTestFlow
        mode="onboarding"
        species={species}
        petName={petName}
        initial={initial}
        onChange={(answers) => useDraft.getState().set({ visionAnswers: answers })}
        onClose={() => goBack('/(onboarding)/craft')}
        onFinish={(answers, after) => {
          // Avant le test, rien n'est connu de ta vision : chaque axe part de zéro. Compte tout neuf : le total part de 0.
          const stars = answers.length * STARS_PER_ANSWER;
          useBilan.getState().set({ answers: answers.length, stars, before: ZERO_CONFIDENCES, after, total: { from: 0, to: stars }, next: '/(onboarding)/vision' });
          router.push('/bilan');
        }}
      />
    </ScreenMotion>
  );
}
