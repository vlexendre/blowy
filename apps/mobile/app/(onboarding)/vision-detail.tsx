/**
 * Inscription · le détail des cinq axes, ouvert par « Pas tout à fait » du portrait (W-A4) : un point par axe, calculé
 * sur les réponses du brouillon (le calcul de la vision du domaine, le même que celui du serveur à l'inscription).
 * « C'est moi » continue ; « Refaire le test » repart des 12 situations. Après l'inscription : Moi › Ta vision.
 */
import { visionText } from '@blowy/content';
import { VISION_AXES, testSignals, visionProfile } from '@blowy/domain';
import { CtaButton, VisionTemplate } from '@blowy/ui';
import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';

import { ScreenMotion } from '@/core';
import { lowerFirst, SEGMENTS, useDraft, useDraftGate } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { naissance } from '@/locales/naissance';
import { onboarding } from '@/locales/onboarding';
import { getLocale } from '@/locales/runtime';
import { visionTest as vt } from '@/locales/vision-test';

export default function OnboardingVisionDetail() {
  const gate = useDraftGate();
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <VisionStep />;
}

function VisionStep() {
  const species = useDraft((d) => d.species);
  const answers = useDraft((d) => d.visionAnswers);
  const profile = useMemo(() => {
    const now = new Date();
    return visionProfile(testSignals(answers, now.toISOString()), now);
  }, [answers]);
  const names = visionText.in(getLocale()).axes;
  const axes = VISION_AXES.map((a) => {
    const value = profile[a].value;
    const n = names[a];
    return {
      key: a,
      name: n.name,
      low: n.low,
      high: n.high,
      value,
      accessibilityLabel: value < -19 ? vt.dotA11y(n.name, lowerFirst(n.low)) : value > 19 ? vt.dotA11y(n.name, lowerFirst(n.high)) : vt.between(n.name),
    };
  });
  return (
    <ScreenMotion>
      <VisionTemplate
        onBack={() => goBack('/(onboarding)/vision')}
        backLabel={onboarding.vision.previous}
        segments={{ done: 4, total: SEGMENTS, label: onboarding.craft.segments(4, SEGMENTS) }}
        species={species}
        title={vt.title}
        subtitle={vt.subtitle}
        axes={axes}
        primaryLabel={vt.itsMe}
        onPrimary={() => router.push('/(onboarding)/prenom')}
        notice={
          <CtaButton
            label={naissance.detail.retake}
            tone="text"
            onPress={() => {
              useDraft.getState().set({ visionAnswers: [] });
              router.replace('/(onboarding)/test');
            }}
          />
        }
      />
    </ScreenMotion>
  );
}
