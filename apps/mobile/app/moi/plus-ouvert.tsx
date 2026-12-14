/**
 * W-B9 « C’est ouvert » : juste après un achat ou le début d'un essai (jamais après une restauration silencieuse).
 * Le minimoa amoureux dans son halo, ce que Minimoa+ ouvre, et pendant l'essai seulement : sa vraie fin et, si le
 * rappel part vraiment (`BillingJobs`, deux jours avant), le jour du rappel. « Voir qui est autour » ouvre la carte.
 */
import { MATCH_RADIUS_KM, trialReminderAt } from '@blowy/domain';
import { CtaButton, PetImage, PromiseTemplate } from '@blowy/ui';
import { kit } from '@blowy/tokens';
import { router, useLocalSearchParams } from 'expo-router';

import { ScreenMotion } from '@/core';
import { useMe } from '@/features/me';
import { useSubscription } from '@/features/plus';
import { common } from '@/locales/common';
import { etoiles } from '@/locales/etoiles';
import { plus } from '@/locales/plus';
import { formatDate } from '@/locales/runtime';

const t = plus.nuit.open;

export default function PlusOuvert() {
  // `suite` : acheté depuis l'offre de fin d'inscription (W-A9) : « Continuer » mène aux alertes.
  const { suite } = useLocalSearchParams<{ suite?: string }>();
  const me = useMe();
  const sub = useSubscription();
  const pet = me.data?.pet;
  const petName = pet?.name ?? common.speciesNames.nino;
  const s = sub.data;
  const end = s?.phase === 'trial' ? s.trialEndsAt : null;
  const remindAt = end && s?.willRenew ? trialReminderAt(end) : null;
  const note = end
    ? [t.until(formatDate(end, { day: 'numeric', month: 'long' })), remindAt && Date.parse(remindAt) > Date.now() ? t.remind(petName, formatDate(remindAt, { day: 'numeric' })) : null]
        .filter(Boolean)
        .join(' ')
    : null;
  return (
    <ScreenMotion>
      <PromiseTemplate
        glow={{ color: kit.or, size: 640, top: 60, opacity: 0.34 }}
        // Pose « amour » de l'espèce (`nino_amour`…), calée sur l'image de la maquette (300 × 300 à 150).
        heroTop={105}
        hero={<PetImage species={pet?.species ?? 'nino'} mood="amour" size={340} accessibilityLabel={t.petA11y(petName)} />}
        title={t.title}
        titleSize={40}
        titleLeading={0.95}
        textTop={480}
        text={t.text(petName, MATCH_RADIUS_KM)}
        note={note}
        actionsBottom={30}
        actions={<CtaButton label={suite ? etoiles.first.cta : t.cta} onPress={() => router.replace((suite ?? '/carte') as never)} />}
      />
    </ScreenMotion>
  );
}
