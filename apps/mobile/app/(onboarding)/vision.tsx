/**
 * Inscription · le portrait (W-A4), après le bilan du test : « Voilà ce que j'ai compris de toi », une phrase écrite
 * à partir des axes nets de la vision (`portraitOf` du domaine, fragments de `portraitText`), leurs libellés en
 * pastilles, « Encore flou » pour les autres. La vision est celle du calcul du domaine sur les réponses du brouillon (le
 * même que celui du serveur à l'inscription). « C'est moi » : « Et toi ? » ; « Pas tout à fait » : le détail des axes.
 */
import { portraitSentence, portraitText, portraitVague, visionText } from '@blowy/content';
import { portraitOf, testSignals, visionProfile } from '@blowy/domain';
import { PortraitTemplate } from '@blowy/ui';
import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';

import { ScreenMotion } from '@/core';
import { SEGMENTS, useDraft, useDraftGate } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';
import { getLocale } from '@/locales/runtime';

export default function OnboardingPortrait() {
  const gate = useDraftGate();
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <PortraitStep />;
}

function PortraitStep() {
  const species = useDraft((d) => d.species);
  const petName = useDraft((d) => d.petName) || common.speciesNames[species];
  const answers = useDraft((d) => d.visionAnswers);
  const { parts, vague } = useMemo(() => {
    const now = new Date();
    return portraitOf(visionProfile(testSignals(answers, now.toISOString()), now));
  }, [answers]);
  const t = portraitText.in(getLocale());
  const axes = visionText.in(getLocale()).axes;
  return (
    <ScreenMotion>
      <PortraitTemplate
        onBack={() => goBack('/(onboarding)/test')}
        backLabel={onboarding.vision.previous}
        segments={{ done: 4, total: SEGMENTS, label: onboarding.craft.segments(4, SEGMENTS) }}
        species={species}
        petLabel={petName}
        intro={t.intro}
        sentence={portraitSentence(t, parts)}
        pills={parts.map((p) => axes[p.axis][p.pole])}
        vague={portraitVague(t, vague)}
        confirmLabel={t.confirm}
        onConfirm={() => router.push('/(onboarding)/prenom')}
        notQuiteLabel={t.notQuite}
        onNotQuite={() => router.push('/(onboarding)/vision-detail')}
      />
    </ScreenMotion>
  );
}
