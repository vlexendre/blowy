/**
 * Choisis ton minimoa (W-A2) : grille 2 × 2 des quatre espèces, la choisie cerclée, « Je prends Nino ». Le minimoa
 * porte le nom de son espèce ; il se renomme ensuite (Mon compte), le premier changement étant libre.
 */
import { cleanPetName, type Species } from '@blowy/domain';
import { color, SpeciesGrid, StepTemplate, Text } from '@blowy/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { ScreenMotion } from '@/core';
import { adoptPendingInvite, SEGMENTS, segmentsAt, useDraft, useDraftHydrated, useStep } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';

const t = onboarding.craft;
const SPECIES: readonly Species[] = ['nino', 'suzie', 'gaston', 'pia'];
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
  const shown = cleanPetName(name) || names[species];
  const done = segmentsAt('craft');

  return (
    <ScreenMotion>
      <StepTemplate
        onBack={fix ? undefined : () => goBack('/(onboarding)/welcome')}
        backLabel={common.back}
        segments={{ done, total: SEGMENTS, label: t.segments(done, SEGMENTS) }}
        title={t.title}
        text={t.text}
        bodyTop={236}
        primaryLabel={fix ? onboarding.preparation.fixCta : t.cta(shown)}
        primaryDisabled={!!refusal}
        footnote={refusal ? <Text size={13} center color={color.danger}>{refusal}</Text> : null}
        onPrimary={() => {
          set({ petName: shown });
          if (fix) router.replace('/(onboarding)/preparation');
          else router.push('/(onboarding)/questions');
        }}
      >
        {/* Le nom se change plus tard (Mon compte › Renommer) : le premier changement est libre. */}
        <SpeciesGrid value={species} onChange={pickSpecies} options={SPECIES.map((s) => ({ species: s, name: names[s], trait: t.traits[s] }))} />
      </StepTemplate>
    </ScreenMotion>
  );
}
