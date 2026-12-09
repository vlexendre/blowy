/**
 * Fin de l'inscription (V7) : le minimoa, sans tenue, et un seul bouton « Retrouver Nino » qui mène à l'accueil.
 * Le reste (séance du jour, plans du soir) attend sur l'accueil : rien n'est promis ici qu'on ne tient pas.
 */
import { NoticePanel, ScreenTemplate, Button } from '@blowy/ui';
import { Redirect, router } from 'expo-router';

import { ScreenMotion } from '@/core';
import { useMe } from '@/features/me';
import { onboarding } from '@/locales/onboarding';

export default function Pret() {
  const me = useMe();
  // Ouvert sans compte prêt (lien direct, rechargement déconnecté) : l'aiguillage décide.
  if (me.isError) return <Redirect href="/" />;
  const pet = me.data?.pet;
  const home = () => router.replace('/(tabs)/pet');
  return (
    <ScreenMotion>
      <ScreenTemplate footer={<Button label={onboarding.pret.find(pet?.name ?? '')} block onPress={home} />}>
        <NoticePanel pet={pet ? { species: pet.species } : null} petSize={180} title={onboarding.pret.ready(me.data?.displayName ?? '')} text={onboarding.pret.readyLine(pet?.name ?? '')} />
      </ScreenTemplate>
    </ScreenMotion>
  );
}
