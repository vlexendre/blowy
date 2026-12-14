/**
 * Onglet Rencontres = « Autour de toi » (W-Carte) : le plan dessiné, le cercle de tes 10 km, les minimoas compatibles
 * en médaillons (sans Minimoa+ : l'espèce de chaque silhouette du serveur, `MapZ.around`, mailles de ~2 km, jamais une
 * identité ; avec Minimoa+ : les repères arrondis et décalés du serveur), toi au centre, les silhouettes d'au-delà et
 * « 12 PLUS LOIN » (`beyond`), puis le bandeau « 3 minimoas compatibles ici » et Minimoa+. Un médaillon touché : la
 * fiche de la personne quand elle t'est présentée aujourd'hui, sinon Minimoa+ (silhouette) ou la carte détaillée. La
 * pastille de zone ouvre la carte détaillée (`/carte` : liste, mode discret, changer de ville). Les présentations du
 * jour s'ouvrent depuis l'accueil, les bonjours à rendre vivent dans Chats. Jamais une distance exacte, jamais un
 * nombre inventé.
 */
import { entitlements } from '@blowy/domain';
import { AROUND_RADIUS, AroundTemplate, type AroundPerson, Banner } from '@blowy/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { ScreenMotion } from '@/core';
import { layoutMedals, projectOnCircle, useQuartierMap } from '@/features/autour';
import { useLiveEncounters } from '@/features/encounters';
import { AreaSheet, useFreshPosition, useZoneEveryone } from '@/features/map';
import { ZoneSheet } from '@/features/map/ZoneSheet';
import { useMe } from '@/features/me';
import { openPlus } from '@/features/plus';
import { autour } from '@/locales/autour';
import { chats as chatsText } from '@/locales/chats';
import { formatNumber } from '@/locales/runtime';
import { carte as carteText, rencontres as t } from '@/locales/rencontres';
import { voisins as v } from '@/locales/voisins';

/** Au plus six médaillons dans le cercle (au-delà, le nombre du bandeau dit le reste). */
const MAX_MEDALS = 6;

export default function RencontresScreen() {
  const router = useRouter();
  const me = useMe();
  const m = me.data;
  const location = useFreshPosition(m);
  const q = useQuartierMap(m);
  const data = q.map.data;
  const encounters = useLiveEncounters();
  // Vraie carte : tous les minimoas de la zone ; nets seulement ceux que tu connais (présentés aujourd'hui, coucous,
  // liens) ou avec Minimoa+ — le serveur vérifie.
  const knownIds = [...(encounters.data?.suggestions ?? []).map((x) => x.user.id), ...(encounters.data?.incoming ?? []).map((x) => x.from.id)];
  const zoneAll = useZoneEveryone(knownIds);
  const [areaSheet, setAreaSheet] = useState(false);
  const [zoneSheet, setZoneSheet] = useState(false);
  const { width, height } = useWindowDimensions();

  const species = m?.pet.species ?? 'nino';
  const petName = m?.pet.name ?? chatsText.yourPet;
  const plus = !!m && entitlements(m.plus).mapEverywhere;
  const center = data?.center ?? null;
  const radiusKm = data?.radiusKm ?? 10;
  const km = formatNumber(radiusKm, { maximumFractionDigits: 1 });
  const bounds = { halfWidth: width / 2, up: 300, down: height - 390 - 190 };
  const presented = new Set((encounters.data?.suggestions ?? []).map((s) => s.user.id));
  const noLocation = !!data && (data.status === 'no_location' || !center);

  const people: AroundPerson[] = !center || !data
    ? []
    : data.around
      ? data.around.blurred.slice(0, MAX_MEDALS).map((p, i) => ({
          key: `a${i}`,
          ...projectOnCircle(center, p, radiusKm, AROUND_RADIUS, true, bounds),
          species: data.around?.species?.[i] ?? null,
          at: { latitude: p.latitude, longitude: p.longitude },
          accessibilityLabel: autour.map.silhouetteA11y,
          onPress: () => openPlus('map'),
        }))
      : data.pins.slice(0, MAX_MEDALS).map((p) => ({
          key: p.user.id,
          ...projectOnCircle(center, p.position, radiusKm, AROUND_RADIUS, true, bounds),
          species: p.user.pet.species,
          outfit: p.user.pet.outfit,
          at: p.position,
          accessibilityLabel: autour.map.pinA11y(p.user.displayName),
          onPress: () => (presented.has(p.user.id) ? router.push({ pathname: '/rencontre/[userId]', params: { userId: p.user.id } }) : router.push('/carte')),
        }));
  // Vraie carte : tout le monde dans la zone (compatibles ou non) ; flous sans Minimoa+ sauf ceux que tu connais.
  const everyone = zoneAll.data?.everyone;
  const mapPeople: AroundPerson[] | undefined = everyone?.map((e, i) => ({
    key: e.user?.id ?? `z${i}`,
    dx: 0,
    dy: 0,
    at: e.position,
    species: e.species,
    outfit: e.user?.pet.outfit,
    blurred: !e.user,
    accessibilityLabel: e.user ? autour.map.pinA11y(e.user.displayName) : autour.map.silhouetteA11y,
    onPress: !e.user
      ? () => openPlus('map')
      : e.relation === 'suggested' || e.relation === 'waved_you' || presented.has(e.user.id)
        ? () => router.push({ pathname: '/rencontre/[userId]', params: { userId: e.user!.id } })
        : undefined,
  }));
  const far = !center || !data ? [] : data.beyond.blurred.slice(0, 8).map((p) => projectOnCircle(center, p, radiusKm, AROUND_RADIUS, false, bounds));

  const chosen = m?.identity.location.chosenCity;
  const cityActive = !!m?.identity.location.chosenCityActive && !!chosen;
  const manual = m?.identity.location.manualArea?.label ?? null;
  const zoneLabel = cityActive && chosen ? chosen.label : (manual ?? carteText.zoneHome(km));
  const denied = (location.permission?.status === 'denied' && !location.permission.canAskAgain) || location.result === 'denied';

  const strip = noLocation
    ? {
        title: t.noLocation.title,
        text: location.result === 'unavailable' ? t.noLocation.unavailable : denied ? (Platform.OS === 'web' ? t.noLocation.deniedWeb : t.noLocation.denied) : t.noLocation.text(petName),
        // Une seule action : activer ; refusée, choisir sa ville à la main (gratuit, App Review 5.1.1(iv)).
        ctaLabel: denied ? v.chooseCity : v.activate,
        onCta: denied ? () => setAreaSheet(true) : () => void location.enable(),
      }
    : plus || !data
      ? null
      : {
          title: data.around ? (data.around.count > 0 ? data.around.label : autour.map.plusEmpty) : carteText.plusTitle,
          text: autour.map.plusText,
          ctaLabel: autour.map.plusCta,
          onCta: () => openPlus('map'),
        };

  return (
    <ScreenMotion>
      <AroundTemplate
        title={autour.map.heading}
        zone={{ label: zoneLabel, onPress: () => setZoneSheet(true), accessibilityHint: autour.map.zoneHint }}
        radiusLabel={autour.map.radius(km)}
        me={{ species, outfit: m?.pet.outfit, label: autour.map.you, accessibilityLabel: autour.map.youA11y(petName) }}
        people={layoutMedals(people, AROUND_RADIUS)}
        far={far}
        farLabel={data && data.beyond.count > 0 ? data.beyond.label.toLocaleUpperCase() : null}
        geo={center ? { center, radiusKm } : null}
        mapInteractive={plus}
        mapPeople={mapPeople}
        strip={strip}
        notice={
          q.map.isError ? (
            <Banner tone="error" title={carteText.loadError} text={v.loadErrorText} actionLabel={carteText.retry} onAction={() => void q.map.refetch()} />
          ) : m?.identity.discreet ? (
            <Banner tone="info" text={carteText.discreetOn} />
          ) : null
        }
      />
      <AreaSheet visible={areaSheet} onClose={() => setAreaSheet(false)} />
      {/* « Ta zone » : réglages de la zone (ville, rayon ; fermés sans Minimoa+), pas une navigation. */}
      <ZoneSheet visible={zoneSheet} onClose={() => setZoneSheet(false)} plus={!!plus} km={km} chosenCity={cityActive && chosen ? chosen.label : null} onCityChanged={() => q.recenter()} />
    </ScreenMotion>
  );
}
