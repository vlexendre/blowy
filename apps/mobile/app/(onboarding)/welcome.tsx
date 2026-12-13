/**
 * Bienvenue (W-A1) : trois minimoas dans le halo de Nino, « Des gens qui veulent la même vie », la promesse en une
 * phrase, « Commencer », « J’ai déjà un compte », la mention d'âge.
 */
import { type PetLook, WelcomeTemplate } from '@blowy/ui';
import { router } from 'expo-router';

import { ScreenMotion } from '@/core';
import { useWelcomeEntrance } from '@/features/intro';
import { onboarding } from '@/locales/onboarding';

const t = onboarding.welcome;
const pets: readonly [PetLook, PetLook, PetLook] = [
  { name: t.petName, species: 'nino', mood: 'joie' },
  { name: t.sideNames[0], species: 'suzie', mood: 'joie' },
  { name: t.sideNames[1], species: 'pia', mood: 'joie' },
];

export default function Welcome() {
  // Au premier lancement, le film d'ouverture compose cet écran (entrée pilotée) avant de se retirer.
  const entrance = useWelcomeEntrance();
  return (
    <ScreenMotion>
      <WelcomeTemplate
        title={t.title}
        subtitle={t.subtitle}
        pets={pets}
        primaryLabel={t.create}
        onPrimary={() => router.push('/(onboarding)/craft')}
        secondaryLabel={t.login}
        onSecondary={() => router.push({ pathname: '/(onboarding)/connexion', params: { mode: 'login' } })}
        note={t.note}
        entrance={entrance}
      />
    </ScreenMotion>
  );
}
