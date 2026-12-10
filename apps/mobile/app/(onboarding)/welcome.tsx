/** Bienvenue (V7-Welcome) : « Prends soin de ton minimoa. », une bulle du minimoa, « C’est parti », « J’ai déjà un compte ». */
import { type PetLook, WelcomeTemplate } from '@blowy/ui';
import { router } from 'expo-router';

import { ScreenMotion } from '@/core';
import { onboarding } from '@/locales/onboarding';

const t = onboarding.welcome;
const nino: PetLook = { name: t.petName, species: 'nino', mood: 'joie' };

export default function Welcome() {
  return (
    <ScreenMotion>
    <WelcomeTemplate
      brand={t.brand}
      tagline={t.sticker}
      title={t.title}
      subtitle={t.subtitle}
      chat={t.chat}
      pet={nino}
      primaryLabel={t.create}
      onPrimary={() => router.push('/(onboarding)/craft')}
      secondaryLabel={t.login}
      onSecondary={() => router.push({ pathname: '/(onboarding)/connexion', params: { mode: 'login' } })}
    />
    </ScreenMotion>
  );
}
