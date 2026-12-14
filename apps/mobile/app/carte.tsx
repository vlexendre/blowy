/**
 * « Autour de toi » en grand (W-Carte), ouverte par la pastille de zone de Rencontres et par « Voir qui est autour »
 * après l'achat (W-B9) : le même gabarit que l'onglet (plan dessiné, cercle, médaillons, étiquettes penchées), sans le
 * bandeau Minimoa+. Avec Minimoa+ : le cercle de 20 km et les minimoas compatibles en médaillons (repères arrondis et
 * décalés du serveur), un médaillon touché ouvre la fiche de la personne. Sans Minimoa+ : les silhouettes de tes 10 km
 * (espèce seulement) ; une silhouette touchée ouvre Minimoa+. Les personnes du jour (bonjours reçus, présentations)
 * sont dans une feuille fermée par défaut, ouverte depuis la poignée du bas ; « Changer de ville » (Minimoa+) est au
 * pied de cette liste et derrière la pastille de zone (sans Minimoa+ : la feuille Minimoa+, « Change de ville » en tête). Le mode discret se règle dans Réglages. Sans position : une
 * seule action (« Activer », ou « Choisir ma ville » si l'accès est refusé). Jamais une distance exacte.
 */
import { entitlements } from '@blowy/domain';
import { AROUND_RADIUS, AroundTemplate, type AroundPerson, Banner, Button, ChoiceGrid, SheetTemplate, Text, titleText } from '@blowy/ui';
import { useMemo, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { ScreenMotion } from '@/core';
import { isWaveLimit, useLiveEncounters, useWave, useWaveBlock } from '@/features/encounters';
import { errorText } from '@/features/links';
import { AreaSheet, CITIES, useCity, useFreshPosition } from '@/features/map';
import { ZoneSheet } from '@/features/map/ZoneSheet';
import { useMe } from '@/features/me';
import { openPlus } from '@/features/plus';
import { layoutMedals, NeighborFiche, projectOnCircle, QuartierList, quartierPeople, useQuartierMap } from '@/features/autour';
import { goBack } from '@/features/session';
import { useDailySeance, useSeanceResults } from '@/features/seance';
import { autour } from '@/locales/autour';
import { chats as chatsText } from '@/locales/chats';
import { formatNumber } from '@/locales/runtime';
import { carte as t, rencontres as listText } from '@/locales/rencontres';
import { voisins as v } from '@/locales/voisins';

/** Au plus sept médaillons dans le cercle (la liste du bas dit le reste). */
const MAX_MEDALS = 7;

export default function AutourScreen() {
  const me = useMe();
  const m = me.data;
  const location = useFreshPosition(m);
  const q = useQuartierMap(m);
  const data = q.map.data;
  const encounters = useLiveEncounters();
  const wave = useWave();
  // Trop de coucous (plafond du jour, coucous en attente) : « Saluer » désactivé, la fiche dit pourquoi.
  const waveBlock = useWaveBlock(wave.error);
  const city = useCity();
  const [selected, setSelected] = useState<string | null>(null);
  const [list, setList] = useState(false);
  const [citySheet, setCitySheet] = useState(false);
  const [zoneSheet, setZoneSheet] = useState(false);
  const [areaSheet, setAreaSheet] = useState(false);
  const { width, height } = useWindowDimensions();

  const plus = !!m && entitlements(m.plus).mapEverywhere;
  const petName = m?.pet.name ?? chatsText.yourPet;
  // La personne du jour de la séance d'abord ; la distance se mesure depuis ton quartier.
  const seanceDay = useDailySeance().data?.day;
  const dayPerson = useSeanceResults((r) => (seanceDay ? (r.results[seanceDay]?.people?.[0]?.suggestion.user.id ?? null) : null));
  const from = m?.identity.location.zone?.center ?? q.zone?.center ?? null;
  const people = useMemo(
    () => quartierPeople({ encounters: encounters.data, pins: q.pins, from, dayPerson }),
    [encounters.data, q.pins, from, dayPerson],
  );
  const current = selected ? (people.byId.get(selected) ?? null) : null;
  const select = (id: string) => {
    setList(false);
    setSelected((s) => (s === id ? null : id));
  };
  const back = () => goBack('/(tabs)/rencontres');

  const radiusKm = m ? entitlements(m.plus).matchRadiusKm : 10;
  const km = formatNumber(radiusKm, { maximumFractionDigits: 1 });
  const center = data?.center ?? q.zone?.center ?? null;
  const noLocation = !!data && (data.status === 'no_location' || !center);
  const bounds = { halfWidth: width / 2, up: 300, down: height - 390 - 190 };

  const medals: AroundPerson[] = !center || !data
    ? []
    : data.around
      ? data.around.blurred.slice(0, MAX_MEDALS).map((p, i) => ({
          key: `a${i}`,
          ...projectOnCircle(center, p, radiusKm, AROUND_RADIUS, true, bounds),
          species: data.around?.species?.[i] ?? null,
          accessibilityLabel: autour.map.silhouetteA11y,
          onPress: () => openPlus('map'),
        }))
      : q.pins.slice(0, MAX_MEDALS).map((p) => ({
          key: p.user.id,
          ...projectOnCircle(center, p.position, radiusKm, AROUND_RADIUS, true, bounds),
          species: p.user.pet.species,
          outfit: p.user.pet.outfit,
          accessibilityLabel: autour.map.pinA11y(p.user.displayName),
          onPress: () => select(p.user.id),
        }));
  const far = !center || !data ? [] : data.beyond.blurred.slice(0, 8).map((p) => projectOnCircle(center, p, radiusKm, AROUND_RADIUS, false, bounds));

  const chosen = m?.identity.location.chosenCity;
  const cityActive = !!m?.identity.location.chosenCityActive && !!chosen;
  const manual = m?.identity.location.manualArea?.label ?? null;
  const zoneLabel = cityActive && chosen ? chosen.label : (manual ?? t.zoneHome(km));
  const denied = (location.permission?.status === 'denied' && !location.permission.canAskAgain) || location.result === 'denied';
  const sheetTitle = v.sheetTitle(people.today.length);

  const banners = (
    <>
      {wave.isError && !isWaveLimit(wave.error) ? <Banner tone="error" text={errorText(wave.error, listText.actionError)} onClose={() => wave.reset()} /> : null}
    </>
  );
  const noLocationBanner = noLocation ? (
    <Banner
      tone="info"
      title={listText.noLocation.title}
      text={location.result === 'unavailable' ? listText.noLocation.unavailable : denied ? (Platform.OS === 'web' ? listText.noLocation.deniedWeb : listText.noLocation.denied) : listText.noLocation.text(petName)}
      // Une seule action : activer ; refusée, choisir sa ville à la main (gratuit, App Review 5.1.1(iv)).
      actionLabel={denied ? v.chooseCity : v.activate}
      onAction={denied ? () => setAreaSheet(true) : () => void location.enable()}
      actionBelow
    />
  ) : null;

  return (
    <ScreenMotion>
      <AroundTemplate
        title={autour.map.heading}
        back={{ onPress: back, label: autour.map.back }}
        // La pastille de zone : changer de ville (Minimoa+), sinon la feuille Minimoa+ ouverte sur « Change de ville ».
        zone={{ label: zoneLabel, onPress: () => setZoneSheet(true), accessibilityHint: autour.map.zoneHint }}
        radiusLabel={autour.map.radius(km)}
        me={{ species: m?.pet.species ?? 'nino', outfit: m?.pet.outfit, label: autour.map.you, accessibilityLabel: autour.map.youA11y(petName) }}
        people={layoutMedals(medals, AROUND_RADIUS)}
        far={far}
        farLabel={data && data.beyond.count > 0 ? data.beyond.label.toLocaleUpperCase() : null}
        strip={null}
        notice={
          q.map.isError || me.isError ? (
            <Banner tone="error" title={t.loadError} text={v.loadErrorText} actionLabel={t.retry} onAction={() => void Promise.all([me.refetch(), q.map.refetch()])} />
          ) : (
            noLocationBanner
          )
        }
        bottom={current ? <NeighborFiche person={current} plus={plus} wave={wave} waveBlock={waveBlock} onClose={() => setSelected(null)} /> : null}
        pull={m && !noLocation ? { title: sheetTitle, text: v.sheetNote, onOpen: () => setList(true), accessibilityLabel: `${sheetTitle}. ${v.expandA11y}` } : null}
      />

      {/* Les personnes du jour : fermée par défaut, on la tire (ou la touche) depuis le bas. */}
      <SheetTemplate visible={list} onClose={() => setList(false)} title={sheetTitle} closeLabel={v.collapseA11y} scroll>
        {m ? (
          <QuartierList
            me={m}
            people={people}
            onSelect={select}
            waveBlock={waveBlock}
            header={
              <>
                <Text size={15} muted>
                  {v.sheetNote}
                </Text>
                {banners}
              </>
            }
            footer={plus ? <Button label={t.city} variant="glass" size="md" onPress={() => (setList(false), setCitySheet(true))} /> : undefined}
          />
        ) : null}
      </SheetTemplate>

      {/* Minimoa+ : changer de ville sans bouger. */}
      <SheetTemplate
        visible={citySheet}
        onClose={() => setCitySheet(false)}
        title={t.cityTitle}
        closeLabel={t.back}
        scroll
        footer={
          cityActive ? (
            <Button
              label={t.cityBack}
              variant="ghost"
              onPress={() => city.clear.mutate(undefined, { onSuccess: () => (q.recenter(), setCitySheet(false)) })}
              loading={city.clear.isPending}
            />
          ) : undefined
        }
      >
        <Text size={15} muted>
          {t.cityText}
        </Text>
        <ChoiceGrid
          items={CITIES.map((c) => ({ key: c.id, label: t.cities[c.id] }))}
          selected={cityActive && chosen ? (CITIES.find((c) => t.cities[c.id] === chosen.label)?.id ?? null) : null}
          onSelect={(id) => {
            const c = CITIES.find((x) => x.id === id);
            if (!c) return;
            city.choose.mutate({ label: t.cities[c.id], latitude: c.latitude, longitude: c.longitude }, { onSuccess: () => (q.recenter(), setCitySheet(false)) });
          }}
        />
        {city.choose.isError ? <Banner tone="error" text={t.cityError} /> : null}
      </SheetTemplate>
      <AreaSheet visible={areaSheet} onClose={() => setAreaSheet(false)} />
      {/* « Ta zone » : réglages de la zone (ville, rayon ; fermés sans Minimoa+). */}
      <ZoneSheet visible={zoneSheet} onClose={() => setZoneSheet(false)} plus={!!plus} km={km} chosenCity={cityActive && chosen ? chosen.label : null} onCityChanged={() => q.recenter()} onMap />
    </ScreenMotion>
  );
}
