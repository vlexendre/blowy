/**
 * Inscription · après le premier bonjour (W-C2) ou « Plus tard » : l'offre de fin d'inscription (W-A9) seulement si un
 * bonjour est vraiment parti (`?waved=1`), s'il y a de vraies personnes compatibles entre 10 et 20 km
 * (`Paywall.teaser.fartherCompatible` > 0), sans Minimoa+, et une seule fois ; sinon les alertes (W-A7).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { useMe } from '@/features/me';
import { markOnboardingOfferSeen, ONBOARDING_ALERTS as ALERTS, onboardingOfferSeen } from '@/features/onboarding/offer';
import { usePaywall } from '@/features/plus';

export default function ApresBonjour() {
  const { waved } = useLocalSearchParams<{ waved?: string }>();
  const me = useMe();
  const paywall = usePaywall();
  const ready = !!me.data && (paywall.isSuccess || paywall.isError);
  useEffect(() => {
    if (!ready) return;
    void (async () => {
      const farther = paywall.data?.teaser.fartherCompatible ?? 0;
      const offer = waved === '1' && farther > 0 && !me.data?.plus && !(await onboardingOfferSeen());
      if (!offer) return router.replace(ALERTS as never);
      await markOnboardingOfferSeen();
      router.replace({ pathname: '/moi/blowy-plus', params: { reason: 'onboarding', suite: ALERTS } });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return null;
}
