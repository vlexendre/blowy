/**
 * Le quartier (W-A6 : le repère de verre dans le halo, « Nino cherche près de chez toi »), après « Et toi ? » et avant la connexion : on ne montre personne sans l'âge
 * ni le coin (Ton chemin, V1). D'abord l'explication (ta zone, pas ton adresse ; jamais ta position exacte), puis un
 * seul « Continuer » qui ouvre la demande du téléphone (règle d'Apple : pas de « plus tard » avant la demande). Refusée
 * ou indisponible : on continue quand même, la ville se choisit à la main depuis l'accueil (Rencontres). Rien n'est envoyé ici : la
 * position du moment est relevée à la création du compte (`useOnboard`), seulement si l'accord est donné.
 */
import { CtaButton, PromiseTemplate, speciesRing, Verre } from '@blowy/ui';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { ScreenMotion, useSession } from '@/core';
import { askLocationPermission } from '@/features/map/location';
import { readPosition, useDraft, useDraftGate, useStep } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { chemin } from '@/locales/chemin';
import { common } from '@/locales/common';

const t = chemin.onboarding.location;

export default function Localisation() {
  const gate = useDraftGate();
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <LocalisationStep />;
}

function LocalisationStep() {
  useStep('localisation');
  const species = useDraft((d) => d.species);
  const petName = useDraft((d) => d.petName);
  const session = useSession();
  const [asking, setAsking] = useState(false);

  const next = async () => {
    if (asking) return;
    setAsking(true);
    const answer = await askLocationPermission();
    useDraft.getState().set({ locationAnswer: Platform.OS === 'web' && answer.status !== 'granted' ? 'unavailable' : answer.status === 'granted' ? 'granted' : 'denied' });
    // Position accordée, pas encore de compte : le point est gardé en mémoire pour la création (jamais sur l'appareil).
    const point = answer.status === 'granted' && !session ? await readPosition() : null;
    if (point) useDraft.getState().set({ location: point });
    setAsking(false);
    // Déjà connecté (compte sans minimoa) : pas besoin de repasser par la connexion.
    router.push(session ? '/(onboarding)/preparation' : '/(onboarding)/connexion');
  };

  return (
    <ScreenMotion>
      <PromiseTemplate
        onBack={() => goBack('/(onboarding)/prenom')}
        backLabel={common.back}
        glow={{ color: speciesRing[species], size: 520, top: 130, opacity: 0.3 }}
        heroTop={150}
        hero={<Verre name="repere" size={200} float />}
        title={t.title(petName)}
        textTop={380}
        text={t.text}
        actions={<CtaButton label={t.cta} onPress={() => void next()} loading={asking} />}
      />
    </ScreenMotion>
  );
}
