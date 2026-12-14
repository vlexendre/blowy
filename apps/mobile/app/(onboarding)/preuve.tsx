/**
 * Inscription · la preuve (W-A7p) : « N personnes veulent la même vie que toi », N = les personnes compatibles
 * présentables dans le rayon (`Encounters.around.count`, même règle que les présentations, par `Audience`), les
 * minimoas de quatre d'entre elles (l'espèce seulement : jamais un visage, jamais une position), « Voir qui » : la
 * présentation du jour (W-A8).
 */
import { FREE_MATCH_RADIUS_KM, MATCH_RADIUS_KM } from '@blowy/domain';
import { ProofTemplate } from '@blowy/ui';
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { ScreenMotion } from '@/core';
import { useEncounters } from '@/features/encounters';
import { useMe } from '@/features/me';
import { SEGMENTS } from '@/features/onboarding';
import { common } from '@/locales/common';
import { naissance } from '@/locales/naissance';
import { onboarding } from '@/locales/onboarding';
import { formatNumber } from '@/locales/runtime';

const t = naissance.proof;

export default function Preuve() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const m = useMe().data;
  const around = useEncounters().data?.around;
  if (!m || !around) return null;
  if (around.count === 0) return <Redirect href="/(onboarding)/premier-bonjour" />;
  const petName = m.pet.name || common.speciesNames[m.pet.species];
  const km = m.plus ? MATCH_RADIUS_KM : FREE_MATCH_RADIUS_KM;
  return (
    <ScreenMotion>
      <ProofTemplate
        segments={{ done: SEGMENTS, total: SEGMENTS, label: onboarding.craft.segments(SEGMENTS, SEGMENTS) }}
        me={m.pet.species}
        others={around.species.slice(0, 4)}
        count={formatNumber(around.count)}
        title={t.title(around.count)}
        text={t.text(petName, km)}
        accessibilityLabel={t.a11y(around.count)}
        ctaLabel={t.cta}
        onCta={() => router.replace({ pathname: '/presente/[userId]', params: { userId, suite: '/(onboarding)/apres-bonjour' } })}
      />
    </ScreenMotion>
  );
}
