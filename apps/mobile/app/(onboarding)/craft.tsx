/**
 * Un œuf t'attend (W-A2) : l'œuf de verre sur son halo, « Sa couleur » choisit l'espèce (vert Nino, rose Suzie, orange
 * Gaston, violet Pia) et change l'œuf et le halo en direct ; trois touchers le font naître (il tremble, il se fêle, il
 * éclate), puis la naissance et le nom (W-A2b). « Réduire les animations » : « Le réveiller », en un toucher.
 */
import type { Species } from '@blowy/domain';
import { EggTemplate } from '@blowy/ui';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { ScreenMotion } from '@/core';
import { adoptPendingInvite, SEGMENTS, segmentsAt, useDraft, useDraftHydrated, useStep } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { naissance } from '@/locales/naissance';
import { onboarding } from '@/locales/onboarding';

const t = naissance.egg;
const SPECIES: readonly Species[] = ['nino', 'suzie', 'gaston', 'pia'];
const names = common.speciesNames;
const isDefaultName = (name: string): boolean => !name.trim() || Object.values(names).some((n) => n === name.trim());

export default function Craft() {
  // Le brouillon gardé sur le téléphone est relu d'abord (reprise après avoir quitté l'app).
  return useDraftHydrated() ? <EggStep /> : null;
}

function EggStep() {
  useStep('craft');
  const species = useDraft((d) => d.species);
  const set = useDraft((d) => d.set);
  useEffect(() => {
    const d = useDraft.getState();
    if (!d.petName) d.set({ petName: names[d.species] });
    // Arrivé par un lien d'invitation : le code suit l'inscription, même si l'app est fermée entre-temps.
    adoptPendingInvite();
  }, []);
  const pickSpecies = (s: Species) => {
    const name = useDraft.getState().petName;
    set(isDefaultName(name) ? { species: s, petName: names[s] } : { species: s });
  };
  const done = segmentsAt('craft');
  return (
    <ScreenMotion>
      <EggTemplate
        onBack={() => goBack('/(onboarding)/welcome')}
        backLabel={common.back}
        segments={{ done, total: SEGMENTS, label: onboarding.craft.segments(done, SEGMENTS) }}
        title={t.title}
        text={t.text}
        species={species}
        colorTitle={t.colorTitle}
        colors={SPECIES.map((s) => ({ species: s, label: t.colors[s] }))}
        onSpecies={pickSpecies}
        note={t.note}
        eggLabel={t.a11y}
        stateLabels={t.states}
        dotsLabel={t.dots(0)}
        wakeLabel={t.wake}
        onHatched={() => router.push('/(onboarding)/eclosion')}
      />
    </ScreenMotion>
  );
}
