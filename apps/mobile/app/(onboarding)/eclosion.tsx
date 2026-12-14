/**
 * Il est là (W-A2b) : le minimoa sort de son œuf, cligne, regarde ; « Comment tu l'appelles ? » (mêmes règles du
 * nom qu'avant : `cleanPetName`, `PET_NAME_MAX`, « Au hasard » parmi les noms de la langue) ; « C'est <nom> » : il
 * saute de joie, puis le test de vision. Revenu de la préparation (`?fix=1&reason=…`) : nom refusé par le filtre.
 */
import { cleanPetName, PET_NAME_MAX } from '@blowy/domain';
import { color, NamingTemplate, Text } from '@blowy/ui';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { SEGMENTS, segmentsAt, useDraft, useDraftGate } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { naissance } from '@/locales/naissance';
import { onboarding } from '@/locales/onboarding';

const t = naissance.birth;

export default function Eclosion() {
  const gate = useDraftGate();
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <NameStep />;
}

function NameStep() {
  const species = useDraft((d) => d.species);
  const name = useDraft((d) => d.petName);
  const set = useDraft((d) => d.set);
  const params = useLocalSearchParams<{ fix?: string; reason?: string }>();
  const fix = params.fix === '1';
  const [refusedName] = useState(() => useDraft.getState().petName);
  const refusal = fix && params.reason && cleanPetName(name) === cleanPetName(refusedName) ? params.reason : null;
  const shown = cleanPetName(name) || common.speciesNames[species];
  const randomName = () => {
    const pool = onboarding.craft.randomNames.filter((n) => n !== name);
    set({ petName: pool[Math.floor(Math.random() * pool.length)] ?? common.speciesNames[species] });
  };
  const done = segmentsAt('craft');
  return (
    <ScreenMotion>
      <NamingTemplate
        onBack={fix ? undefined : () => goBack('/(onboarding)/craft')}
        backLabel={common.back}
        segments={{ done, total: SEGMENTS, label: onboarding.craft.segments(done, SEGMENTS) }}
        species={species}
        petLabel={t.petA11y(shown)}
        title={t.title}
        text={t.text}
        nameLabel={t.nameLabel}
        name={name}
        placeholder={common.speciesNames[species]}
        maxLength={PET_NAME_MAX}
        onName={(v) => set({ petName: v.slice(0, PET_NAME_MAX) })}
        randomLabel={t.random}
        randomA11y={t.randomA11y}
        onRandom={randomName}
        ctaLabel={fix ? onboarding.preparation.fixCta : t.cta(shown)}
        ctaDisabled={!cleanPetName(name) || !!refusal}
        footnote={refusal ? <Text size={13} center color={color.danger}>{refusal}</Text> : null}
        onCta={() => {
          set({ petName: shown });
          if (fix) router.replace('/(onboarding)/preparation');
          else router.push('/(onboarding)/test');
        }}
      />
    </ScreenMotion>
  );
}
