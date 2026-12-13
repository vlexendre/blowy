/**
 * Banc du film des étoiles (W-B5b), développement seulement (`app/dev/_layout.tsx` le ferme hors `__DEV__`) : le bilan
 * avec des valeurs d'essai fixes ; `?t=<ms>` ou `__etoilesAt(ms)` fige l'horloge (film image par image). Jamais montré
 * aux gens.
 */
import { BilanTemplate } from '@blowy/ui';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { etoiles } from '@/locales/etoiles';

const t = etoiles.bilan;

export default function DevEtoiles() {
  const { t: param, n } = useLocalSearchParams<{ t?: string; n?: string }>();
  const [at, setAt] = useState<number | undefined>(param === undefined ? undefined : Number(param));
  // Film image par image (web) : la page de capture pose l'instant voulu.
  useEffect(() => {
    (globalThis as { __etoilesAt?: (ms: number) => void }).__etoilesAt = setAt;
  }, []);
  const answers = Number(n ?? 5);
  const stars = answers * 3;
  return (
    <BilanTemplate
      species="nino"
      petLabel={t.petA11y('Nino')}
      answers={answers}
      stars={stars}
      starsPrefix={t.prefix}
      starsSuffix={t.suffix(stars)}
      starsA11y={t.a11y(stars)}
      total={{ from: 240, to: 240 + stars, accessibilityLabel: t.total(240 + stars) }}
      line={t.line(answers, 48)}
      gauges={[
        { key: 'rythme', label: 'Calme ou dehors', before: 40, after: 62, accessibilityLabel: '' },
        { key: 'cap', label: 'Improviser ou prévoir', before: 20, after: 38, accessibilityLabel: '' },
      ]}
      sharperLabel={t.sharper}
      steady={t.steady}
      sentence={t.sentence('Nino')}
      ctaLabel={t.cta}
      onCta={() => undefined}
      at={at}
    />
  );
}
