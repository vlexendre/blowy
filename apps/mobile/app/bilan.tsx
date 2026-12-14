/**
 * W-B5b « + N étoiles » : la fin du test de vision (inscription ou test repassé) et des questions du jour, à la place
 * de la fermeture sèche. Les données arrivent par `useBilan` (écran précédent) ; sans elles (rechargement), on passe à
 * la suite. Le film dure moins de 3 s, puis repos ; « Réduire les animations » : l'état final.
 */
import { visionText } from '@blowy/content';
import { BilanTemplate, haptic } from '@blowy/ui';
import { Redirect, router } from 'expo-router';

import { ScreenMotion } from '@/core';
import { movedAxes, sharpnessOf, useBilan } from '@/features/bilan';
import { useMe } from '@/features/me';
import { useDraft } from '@/features/onboarding';
import { common } from '@/locales/common';
import { etoiles } from '@/locales/etoiles';
import { getLocale } from '@/locales/runtime';

const t = etoiles.bilan;

export default function Bilan() {
  const data = useBilan((s) => s.data);
  const me = useMe();
  const draft = useDraft();
  if (!data) return <Redirect href="/" />;
  const species = me.data?.pet.species ?? draft.species ?? 'nino';
  const petName = me.data?.pet.name ?? (draft.petName || common.speciesNames[species]);
  const names = visionText.in(getLocale()).axes;
  const gauges = movedAxes(data.before, data.after).map((a) => ({
    key: a,
    label: names[a].name,
    before: data.before[a],
    after: data.after[a],
    accessibilityLabel: t.gaugeA11y(names[a].name, data.before[a], data.after[a]),
  }));
  const next = () => {
    const to = data.next;
    useBilan.getState().clear();
    router.replace(to as never);
  };
  return (
    <ScreenMotion>
      <BilanTemplate
        species={species}
        petLabel={t.petA11y(petName)}
        answers={data.answers}
        stars={data.stars}
        starsPrefix={t.prefix}
        starsSuffix={t.suffix(data.stars)}
        starsA11y={t.a11y(data.stars)}
        total={data.total ? { ...data.total, accessibilityLabel: t.total(data.total.to) } : null}
        line={t.line(data.answers, sharpnessOf(data.after))}
        gauges={gauges}
        sharperLabel={t.sharper}
        steady={t.steady}
        sentence={t.sentence(petName)}
        ctaLabel={t.cta}
        onCta={next}
        onImpact={() => haptic('light')}
      />
    </ScreenMotion>
  );
}
