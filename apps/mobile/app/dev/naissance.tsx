/**
 * Banc de la naissance (W-A2 puis W-A2b), développement seulement : trois touchers datés sur une horloge figée
 * (`?t=<ms>` ou `__naissanceAt(ms)`), pour le film image par image. Jamais montré aux gens.
 */
import { EGG_BURST_MS, EggTemplate, NamingTemplate } from '@blowy/ui';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { naissance } from '@/locales/naissance';

const TAPS = [500, 1300, 2100] as const;
const HATCH = TAPS[2] + EGG_BURST_MS;
const JOY = 2400;

export default function DevNaissance() {
  const { t: param } = useLocalSearchParams<{ t?: string }>();
  const [at, setAt] = useState(Number(param ?? 0));
  useEffect(() => {
    (globalThis as { __naissanceAt?: (ms: number) => void }).__naissanceAt = setAt;
  }, []);
  const segments = { done: 1, total: 5 };
  if (at < HATCH) {
    return (
      <EggTemplate
        backLabel=""
        onBack={() => undefined}
        segments={segments}
        title={naissance.egg.title}
        text={naissance.egg.text}
        species="nino"
        colorTitle={naissance.egg.colorTitle}
        colors={(['nino', 'suzie', 'gaston', 'pia'] as const).map((s) => ({ species: s, label: naissance.egg.colors[s] }))}
        onSpecies={() => undefined}
        note={naissance.egg.note}
        eggLabel={naissance.egg.a11y}
        stateLabels={naissance.egg.states}
        dotsLabel=""
        wakeLabel={naissance.egg.wake}
        onHatched={() => undefined}
        scripted={{ at, taps: [...TAPS] }}
      />
    );
  }
  return (
    <NamingTemplate
      backLabel=""
      onBack={() => undefined}
      segments={segments}
      species="nino"
      petLabel=""
      title={naissance.birth.title}
      text={naissance.birth.text}
      nameLabel={naissance.birth.nameLabel}
      name="Nino"
      placeholder="Nino"
      maxLength={14}
      onName={() => undefined}
      randomLabel={naissance.birth.random}
      randomA11y=""
      onRandom={() => undefined}
      ctaLabel={naissance.birth.cta('Nino')}
      onCta={() => undefined}
      scripted={{ at: at - HATCH, joyAt: JOY }}
    />
  );
}
