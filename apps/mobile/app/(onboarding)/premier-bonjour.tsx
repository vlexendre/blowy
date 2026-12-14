/**
 * Inscription · après la création du compte : la preuve et le premier bonjour (W-A7p, W-A8), sinon « Nino part
 * chercher » (W-A8b). Règle : les personnes compatibles présentables dans le rayon (`Encounters.around`, même règle que
 * les présentations, par `Audience`) et une présentation du jour :
 * - au moins une : la preuve (`/preuve`), puis la présentation (`/presente/<id>`), le bonjour, W-C2, puis
 *   `/apres-bonjour` (l'offre de fin d'inscription ou les alertes) ;
 * - personne : W-A8b, « Continuer » (les alertes), « Inviter quelqu’un » ; s'il y a de vraies personnes compatibles
 *   entre 10 et 20 km (`Paywall.teaser.fartherCompatible`), leur nombre et « Voir plus loin » (la feuille Minimoa+).
 * Position refusée : la zone se choisit d'abord à la main (`AreaSheet`), puis la même règle. Jamais de personne
 * fictive, jamais de compteur inventé.
 */
import { FREE_MATCH_RADIUS_KM, MATCH_RADIUS_KM } from '@blowy/domain';
import { SearchingTemplate } from '@blowy/ui';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { useEncounters } from '@/features/encounters';
import { AreaSheet } from '@/features/map';
import { useMe } from '@/features/me';
import { SEGMENTS } from '@/features/onboarding';
import { ONBOARDING_ALERTS as ALERTS } from '@/features/onboarding/offer';
import { openPlus, usePaywall } from '@/features/plus';
import { common } from '@/locales/common';
import { etoiles } from '@/locales/etoiles';
import { naissance } from '@/locales/naissance';
import { onboarding } from '@/locales/onboarding';

const t = etoiles.first;

export default function PremierBonjour() {
  const me = useMe();
  const m = me.data;
  const located = !!m?.identity.location.consentAt;
  const encounters = useEncounters();
  const paywall = usePaywall();
  const [areaDismissed, setAreaDismissed] = useState(false);
  const suggestion = encounters.data?.suggestions.find((s) => !s.waved);
  const around = encounters.data?.around?.count ?? (suggestion ? 1 : 0);

  if (!m || (located && encounters.isLoading)) return null;
  if (suggestion && around > 0) return <Redirect href={{ pathname: '/(onboarding)/preuve', params: { userId: suggestion.user.id } }} />;

  const petName = m.pet.name || common.speciesNames[m.pet.species];
  const km = m.plus ? MATCH_RADIUS_KM : FREE_MATCH_RADIUS_KM;
  const farther = paywall.data?.teaser.fartherCompatible ?? 0;
  return (
    <ScreenMotion>
      <SearchingTemplate
        segments={{ done: SEGMENTS, total: SEGMENTS, label: onboarding.craft.segments(SEGMENTS, SEGMENTS) }}
        species={m.pet.species}
        petLabel={t.petA11y(petName)}
        title={t.searchTitle(petName)}
        text={t.searchTextNamed(petName, km)}
        primary={{ label: t.cta, onPress: () => router.replace(ALERTS as never) }}
        secondary={{ label: t.invite, onPress: () => router.push('/(onboarding)/invite') }}
        further={
          farther > 0 && !m.plus
            ? { line: naissance.further.line(farther, FREE_MATCH_RADIUS_KM, MATCH_RADIUS_KM), label: naissance.further.cta, onPress: () => openPlus('far_away') }
            : null
        }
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
