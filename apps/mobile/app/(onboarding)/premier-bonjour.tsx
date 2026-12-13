/**
 * Inscription · premier bonjour, juste après la création du compte (W-A8, W-A8b), avant les alertes (W-A7) :
 * - une vraie personne compatible présentable dans les 10 km (les présentations du jour, `GET /v1/encounters`, même
 *   règle et même `Audience`) : sa présentation (`/presente/<id>`), « Plus tard » ou « Dire bonjour » (un vrai bonjour,
 *   compté dans la limite du jour, puis W-C2) ;
 * - sinon : « Nino part chercher », « Continuer » et « Inviter quelqu’un » (le partage d'invitation existant).
 * Position refusée : la zone se choisit d'abord à la main (`AreaSheet`), puis la même règle. Jamais de personne
 * fictive, jamais de compteur inventé.
 */
import { MATCH_RADIUS_KM, FREE_MATCH_RADIUS_KM } from '@blowy/domain';
import { SearchingTemplate } from '@blowy/ui';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { useEncounters } from '@/features/encounters';
import { AreaSheet } from '@/features/map';
import { useMe } from '@/features/me';
import { SEGMENTS } from '@/features/onboarding';
import { common } from '@/locales/common';
import { etoiles } from '@/locales/etoiles';
import { onboarding } from '@/locales/onboarding';

/** Après le premier bonjour (ou « Plus tard ») : les alertes, puis la photo prise sur le moment. */
const SUITE = '/pet/notifications?then=verif';
const t = etoiles.first;

export default function PremierBonjour() {
  const me = useMe();
  const m = me.data;
  const located = !!m?.identity.location.consentAt;
  const encounters = useEncounters();
  const [areaDismissed, setAreaDismissed] = useState(false);
  const suggestion = encounters.data?.suggestions[0];

  if (!m || (located && encounters.isLoading)) return null;
  if (suggestion && !suggestion.waved) return <Redirect href={{ pathname: '/presente/[userId]', params: { userId: suggestion.user.id, suite: SUITE } }} />;

  const petName = m.pet.name || common.speciesNames[m.pet.species];
  const km = m.plus ? MATCH_RADIUS_KM : FREE_MATCH_RADIUS_KM;
  return (
    <ScreenMotion>
      <SearchingTemplate
        segments={{ done: SEGMENTS, total: SEGMENTS, label: onboarding.craft.segments(SEGMENTS, SEGMENTS) }}
        species={m.pet.species}
        petLabel={t.petA11y(petName)}
        title={t.searchTitle(petName)}
        text={t.searchTextNamed(petName, km)}
        primary={{ label: t.cta, onPress: () => router.replace(SUITE as never) }}
        secondary={{ label: t.invite, onPress: () => router.push('/(onboarding)/invite') }}
      />
      {/* Position refusée : la zone choisie à la main, puis la même règle. */}
      <AreaSheet
        visible={!located && !areaDismissed}
        onClose={() => {
          setAreaDismissed(true);
          void encounters.refetch();
        }}
      />
    </ScreenMotion>
  );
}
