/**
 * Avant la demande de notifications du téléphone (W-A7 : le minimoa surpris, « Il te dit quand il a quelqu’un ») (montré une fois, depuis l'accueil : `usePushIntroOnce`).
 * Ce que les notifications apportent (quelqu'un te fait signe, ta série, le rappel avant la fin d'un essai), leur
 * limite (3 par jour hors messages, jamais la nuit), puis un seul bouton « Continuer » qui ouvre la demande du système
 * (HIG Privacy : un seul bouton, qui mène à la demande ; docs/AUDIT-APPLE.md). Refuser ne bloque rien (App Review
 * 4.5.4) : on le dit (après la demande), on revient à l'accueil, et le réglage reste dans Moi › Réglages › Alertes.
 */
import { Appear, Banner, CtaButton, Figure, PromiseTemplate, speciesRing } from '@blowy/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { usePushPermission } from '@/features/notifications';
import { usePet } from '@/features/pet';
import { common } from '@/locales/common';
import { accueil } from '@/locales/accueil';

const t = accueil.notifIntro;

export default function NotificationsIntro() {
  const pet = usePet();
  const { ask } = usePushPermission();
  const [asking, setAsking] = useState(false);
  const [denied, setDenied] = useState(false);
  const species = pet.data?.pet.species ?? 'nino';
  const petName = pet.data?.pet.name ?? common.speciesNames.nino;
  // Dans l'inscription (`?then=verif`) : la photo prise sur le moment vient ensuite, puis « Retrouver Nino ».
  const { then } = useLocalSearchParams<{ then?: string }>();
  const close = () =>
    then === 'verif'
      ? router.replace({ pathname: '/verif', params: { next: '/(onboarding)/pret' } })
      : router.canGoBack()
        ? router.back()
        : router.replace('/(tabs)/pet');

  const onContinue = async () => {
    if (denied) return close();
    setAsking(true);
    const answer = await ask();
    setAsking(false);
    if (answer === 'denied') setDenied(true);
    else close();
  };

  return (
    <ScreenMotion>
      <PromiseTemplate
        onBack={close}
        backLabel={common.back}
        glow={{ color: speciesRing[species], size: 520, top: 110, opacity: 0.3 }}
        heroTop={130}
        hero={<Figure species={species} pose="surpris" crop="reaction" w={250} h={240} animated accessibilityLabel={petName} />}
        title={t.title}
        textTop={392}
        text={t.text}
        actions={
          <>
            {denied ? (
              <Appear key="denied">
                <Banner tone="info" text={t.denied} />
              </Appear>
            ) : null}
            <CtaButton label={t.cta} onPress={() => void onContinue()} loading={asking} />
          </>
        }
      />
    </ScreenMotion>
  );
}
