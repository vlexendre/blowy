/** Choisis ton minimoa (W-A2) : une des 4 espèces dans son halo, un petit nom, « Je prends Nino ». Ensuite, il pose les questions. */
import { cleanPetName, PET_NAME_MAX, type Species } from '@blowy/domain';
import { Button, OnboardingTemplate, SpeciesPicker, TextField } from '@blowy/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { ScreenMotion } from '@/core';
import { adoptPendingInvite, progressAt, useDraft, useDraftHydrated, useStep } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';

const t = onboarding.craft;
const names = common.speciesNames;
const isDefaultName = (name: string): boolean => !name.trim() || Object.values(names).some((n) => n === name.trim());

export default function Craft() {
  // Le brouillon gardé sur le téléphone est relu d'abord (reprise après avoir quitté l'app).
  return useDraftHydrated() ? <CraftStep /> : null;
}

function CraftStep() {
  useStep('craft');
  const species = useDraft((d) => d.species);
  const petName = useDraft((d) => d.petName);
  const set = useDraft((d) => d.set);
  const name = petName;
  // Revenu de la préparation : nom refusé par le filtre (`?fix=1&reason=…`) ; valider relance la création.
  const params = useLocalSearchParams<{ fix?: string; reason?: string }>();
  const fix = params.fix === '1';
  const [refusedName] = useState(() => useDraft.getState().petName);
  const refusal = fix && params.reason && cleanPetName(name) === cleanPetName(refusedName) ? params.reason : null;

  // Premier passage : le pet porte le nom de son espèce, la personne le change si elle veut.
  useEffect(() => {
    const d = useDraft.getState();
    if (!d.petName) d.set({ petName: names[d.species] });
    // Arrivé par un lien d'invitation : le code suit l'inscription, même si l'app est fermée entre-temps.
    adoptPendingInvite();
  }, []);

  const pickSpecies = (s: Species) => set(isDefaultName(petName) ? { species: s, petName: names[s] } : { species: s });
  const randomName = () => {
    const pool = t.randomNames.filter((n) => n !== petName);
    set({ petName: pool[Math.floor(Math.random() * pool.length)] ?? names[species] });
  };
  const display = (cleanPetName(name) || names[species]).toLowerCase();

  return (
    <ScreenMotion>
    <OnboardingTemplate
      {...progressAt('craft')}
      onBack={fix ? undefined : () => goBack('/(onboarding)/welcome')}
      backLabel={common.back}
      title={t.title}
      text={t.text}
      primaryLabel={fix ? onboarding.preparation.fixCta : t.cta(cleanPetName(name) || names[species])}
      primaryDisabled={!cleanPetName(name) || !!refusal}
      onPrimary={() => {
        set({ petName: cleanPetName(name) });
        if (fix) router.replace('/(onboarding)/preparation');
        else router.push('/(onboarding)/questions');
      }}
    >
      {/* Le pet choisi bondit au centre, les autres passent la tête ; le nom tapé le fait hocher la tête. */}
      <SpeciesPicker
        value={species}
        onChange={pickSpecies}
        names={names}
        speech={t.speech(display)}
        speechHighlight={display}
        nodKey={display}
      />
      <TextField
        label={t.nameLabel}
        error={refusal}
        value={name}
        onChangeText={(v) => set({ petName: v.slice(0, PET_NAME_MAX) })}
        placeholder={t.namePlaceholder}
        maxLength={PET_NAME_MAX}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="done"
        large
        accessibilityLabel={t.nameLabel}
        right={<Button label={t.random} size="chip" variant="glass" onPress={randomName} accessibilityLabel={t.randomLabel} />}
      />
    </OnboardingTemplate>
    </ScreenMotion>
  );
}
