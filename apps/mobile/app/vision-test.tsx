/**
 * Repasser le test de vision (ou le passer, pour un compte sans test) : les 12 situations (W-A3) avec la carte « Ta
 * vision se précise » (aperçu du serveur au fil des réponses), puis `api.vision.retakeTest`, le bilan des réponses
 * (W-B5b : étoiles gagnées, axes avant / après) et « Ta vision » (`/moi/vision`). Rien n'est gardé si on ferme avant
 * la fin.
 */
import type { AxisConfidences, VisionProfileDto } from '@blowy/contract';
import { EmptyState, ScreenTemplate } from '@blowy/ui';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ScreenMotion } from '@/core';
import { useBilan, ZERO_CONFIDENCES } from '@/features/bilan';
import { useMyVision, useRetakeVisionTest } from '@/features/encounters';
import { useMe } from '@/features/me';
import { useVisionTest } from '@/features/onboarding';
import { VisionTestFlow } from '@/features/onboarding/VisionTestFlow';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';
import { visionTest as vt } from '@/locales/vision-test';

const confidencesOf = (p: VisionProfileDto | undefined): AxisConfidences =>
  p ? (Object.fromEntries(p.axes.map((a) => [a.axis, a.confidence])) as AxisConfidences) : ZERO_CONFIDENCES;

export default function VisionTestScreen() {
  const me = useMe();
  const test = useVisionTest();
  const mine = useMyVision();
  const retake = useRetakeVisionTest();
  const species = me.data?.pet.species ?? 'nino';
  const petName = me.data?.pet.name ?? common.speciesNames[species];
  const close = () => goBack('/(tabs)/pet');

  if (test.isError) {
    return (
      <ScreenMotion>
        <ScreenTemplate scroll={false}>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyState peek species={species} mood="triste" title={onboarding.vision.loadErrorTitle} text={onboarding.vision.loadErrorText} actionLabel={common.retry} onAction={() => void test.refetch()} />
          </View>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  return (
    <ScreenMotion>
      <VisionTestFlow
        mode="retake"
        species={species}
        petName={petName}
        onClose={close}
        busy={retake.isPending}
        error={retake.isError ? vt.saveError : null}
        onFinish={(answers) => {
          const before = confidencesOf(mine.data);
          const from = me.data?.stars;
          retake.mutate(answers, {
            onSuccess: (profile) => {
              const stars = profile.starsEarned ?? 0;
              useBilan.getState().set({ answers: answers.length, stars, before, after: confidencesOf(profile), total: from === undefined ? null : { from, to: from + stars }, next: '/moi/vision' });
              router.replace('/bilan');
            },
          });
        }}
      />
    </ScreenMotion>
  );
}
