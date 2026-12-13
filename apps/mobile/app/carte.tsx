/**
 * « Autour de toi » (W-Carte), ouverte depuis Rencontres : la carte de ta zone (épingles fixes et arrondies du serveur,
 * mode discret), avec une feuille à crans « Aujourd'hui · 3 personnes » (bonjours reçus et présentations du jour).
 * Sans Minimoa+ : le cercle de tes 10 km, des silhouettes floues et un nombre (`MapZ.around`, puis `beyond` jusqu'à
 * 20 km), jamais un minimoa ni une position, et l'entrée de Minimoa+. Minimoa+ : les minimoas compatibles jusqu'à 20 km,
 * toute la carte et « Changer de ville ». Une API ou une build plus ancienne (sans `around`) : les repères de la zone.
 * Sans position : la liste seule, avec une seule action (« Activer », ou « Choisir ma ville » si l'accès est refusé).
 * VoiceOver : la vue en liste s'ouvre d'elle-même, et la pilule « Liste » la propose à tous. Distance toujours en
 * bandes (« dans ton quartier »), jamais au mètre ; photos floues pour tout le monde jusqu'au lien noué.
 */
import { entitlements } from '@blowy/domain';
import {
  Banner,
  Button,
  ChoiceGrid,
  MapPlusStrip,
  MapTemplate,
  MapZoneBar,
  PeopleSheet,
  PillToggle,
  ScreenTemplate,
  SettingsTemplate,
  SheetTemplate,
  Skeleton,
  Stack,
  Sticker,
  Text,
  useFirstTime,
} from '@blowy/ui';
import { useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { ScreenMotion, useScreenReader } from '@/core';
import { isWaveLimit, useLiveEncounters, useWave, useWaveBlock } from '@/features/encounters';
import { errorText } from '@/features/links';
import { AreaSheet, CITIES, useCity, useDiscreet, useFreshPosition } from '@/features/map';
import { MapLayer } from '@/features/map/MapLayer';
import { useMe } from '@/features/me';
import { openPlus } from '@/features/plus';
import { NeighborFiche, QuartierList, quartierPeople, useQuartierMap } from '@/features/autour';
import { goBack } from '@/features/session';
import { useDailySeance, useSeanceResults } from '@/features/seance';
import { autour } from '@/locales/autour';
import { chats as chatsText } from '@/locales/chats';
import { chemin } from '@/locales/chemin';
import { formatNumber } from '@/locales/runtime';
import { carte as t, rencontres as listText } from '@/locales/rencontres';
import { voisins as v } from '@/locales/voisins';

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
  const discreet = useDiscreet();
  const city = useCity();
  const reader = useScreenReader();
  const [listChoice, setListChoice] = useState<boolean | null>(null);
  const listView = listChoice ?? reader;
  const [selected, setSelected] = useState<string | null>(null);
  const [citySheet, setCitySheet] = useState(false);
  const [areaSheet, setAreaSheet] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(0);
  const land = useFirstTime('carte:land');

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
  const select = (id: string) => setSelected((s) => (s === id ? null : id));
  const fiche = current ? <NeighborFiche person={current} plus={plus} wave={wave} waveBlock={waveBlock} onClose={() => setSelected(null)} /> : null;
  const sheetTitle = v.sheetTitle(people.today.length);

  const banners = (
    <>
      {m?.identity.discreet && !listView ? <Banner tone="info" text={t.discreetOn} /> : null}
      {discreet.isError ? <Banner tone="error" text={listText.actionError} onClose={() => discreet.reset()} /> : null}
      {wave.isError && !isWaveLimit(wave.error) ? <Banner tone="error" text={errorText(wave.error, listText.actionError)} onClose={() => wave.reset()} /> : null}
    </>
  );

  // ── Chargement, erreur ──────────────────────────────────────────────────
  if (!m || !data) {
    const failed = me.isError || q.map.isError;
    return (
      <ScreenMotion>
        <ScreenTemplate>
          {failed ? (
            <Banner
              tone="error"
              title={t.loadError}
              text={v.loadErrorText}
              actionLabel={t.retry}
              onAction={() => void Promise.all([me.refetch(), q.map.refetch()])}
            />
          ) : (
            <Stack top={6}>
              <Skeleton height={56} width="70%" radius="md" />
              <Skeleton height={420} radius="xl" />
            </Stack>
          )}
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const zone = q.zone;
  const noLocation = data.status === 'no_location' || !data.center || !zone;
  const back = () => goBack('/(tabs)/rencontres');
  const listToggle = (
    <PillToggle label={v.list} value={listView} onValueChange={(on) => (setListChoice(on), setSelected(null))} accessibilityLabel={v.listA11y(listView)} />
  );

  // ── La liste seule : sans position (une seule action), ou vue en liste (VoiceOver) ─────────────────────────
  if (noLocation || listView || !zone) {
    const denied = (location.permission?.status === 'denied' && !location.permission.canAskAgain) || location.result === 'denied';
    const web = Platform.OS === 'web';
    const place = noLocation ? (
      <Banner
        tone="info"
        title={listText.noLocation.title}
        text={
          location.result === 'unavailable'
            ? listText.noLocation.unavailable
            : denied
              ? web
                ? listText.noLocation.deniedWeb
                : listText.noLocation.denied
              : listText.noLocation.text(petName)
        }
        // Une seule action : activer ; refusée, choisir sa ville à la main (gratuit, App Review 5.1.1(iv)).
        actionLabel={denied ? v.chooseCity : v.activate}
        onAction={denied ? () => setAreaSheet(true) : () => void location.enable()}
        actionBelow
      />
    ) : null;
    return (
      <ScreenMotion>
        <SettingsTemplate title={autour.map.title} onBack={back} backLabel={autour.map.back} right={noLocation ? undefined : listToggle}>
          <QuartierList
            me={m}
            people={people}
            showAround={!noLocation}
            selected={selected}
            fiche={fiche}
            onSelect={select}
            waveBlock={waveBlock}
            header={
              <>
                {place}
                {noLocation ? null : <Text size={15} muted>{`${sheetTitle} · ${v.sheetNote}`}</Text>}
                {banners}
              </>
            }
          />
        </SettingsTemplate>
        <AreaSheet visible={areaSheet} onClose={() => setAreaSheet(false)} />
      </ScreenMotion>
    );
  }

  // ── La carte et sa feuille ────────────────────────────────────────────────
  const km = formatNumber(zone.radiusKm, { maximumFractionDigits: 1 });
  const chosen = m.identity.location.chosenCity;
  const cityActive = m.identity.location.chosenCityActive && !!chosen;
  const manual = m.identity.location.manualArea?.label ?? null;
  // Où l'on est : ta zone, la ville choisie (Minimoa+), ou ailleurs (Minimoa+ a déplacé la carte).
  const panned = plus && !!q.at;
  const recenter = () => {
    setSelected(null);
    q.recenter();
  };
  const backHome = () => city.clear.mutate(undefined, { onSuccess: recenter });
  const privacy = chemin.carte.privacy;
  const zoneBar = panned ? (
    <MapZoneBar label={t.zoneAway} away note={privacy} actionLabel={t.recenter} actionA11y={t.recenterA11y} onAction={recenter} />
  ) : cityActive && chosen ? (
    <MapZoneBar label={t.zoneCity(chosen.label, km)} away note={privacy} actionLabel={t.cityBack} onAction={backHome} actionLoading={city.clear.isPending} />
  ) : (
    <MapZoneBar label={manual ? t.zoneHomeNamed(manual, km) : t.zoneHome(km)} note={privacy} />
  );
  // Les silhouettes et leur nombre viennent du serveur : rien à zéro. Sans Minimoa+ (`around`), aucun repère : les
  // silhouettes de tes 10 km et celles d'au-delà, jusqu'à 20 km.
  const beyond = data.beyond.count > 0 ? data.beyond : null;
  const around = data.around ?? null;
  const blurred = [...(around?.blurred ?? []), ...(beyond?.blurred ?? [])];
  // Minimoa+ : un seul bouton (revenir à sa zone se fait depuis la pilule de zone, en haut). Gratuit : la proposition
  // de la carte, que la liste ne montre que si elle n'en a pas déjà une, et jamais quand elle est vide.
  const footer = plus ? <Button label={t.city} variant="glass" size="md" onPress={() => setCitySheet(true)} /> : undefined;
  const plusOffer = plus ? undefined : around ? (
    <MapPlusStrip title={around.count > 0 ? around.label : autour.map.plusEmpty} text={autour.map.plusText} ctaLabel={autour.map.plusCta} onPress={() => openPlus('map')} />
  ) : beyond ? (
    <MapPlusStrip title={t.plusFar(beyond.count)} text={t.plusFarText(beyond.strong)} ctaLabel={t.plusCta} onPress={() => openPlus('far_away')} />
  ) : (
    <MapPlusStrip title={t.plusTitle} text={t.plusText} ctaLabel={t.plusCta} onPress={() => openPlus('map')} />
  );

  return (
    <ScreenMotion>
      <MapTemplate
        title={autour.map.title}
        zone={zoneBar}
        onBack={back}
        backLabel={autour.map.back}
        right={
          <Stack direction="row" gap={8} align="center">
            {listToggle}
            <PillToggle
              label={t.discreet}
              value={m.identity.discreet}
              onValueChange={(on) => discreet.mutate(on)}
              accessibilityLabel={t.discreetA11y(m.identity.discreet)}
              disabled={discreet.isPending}
            />
          </Stack>
        }
        map={(frame) => (
          <MapLayer
            center={zone.center}
            radiusKm={zone.radiusKm}
            free={!plus}
            onRegionChange={plus ? q.onRegionChange : undefined}
            land={land}
            insetTop={frame.top}
            insetBottom={frame.bottom}
            safeTop={frame.safeTop}
            safeBottom={frame.safeBottom}
            measured={frame.measured}
            focusKey={q.focus}
            clusterA11y={t.cluster}
            onClusterPress={plus ? undefined : () => openPlus('map')}
            me={{ pet: m.pet, label: t.me, accessibilityLabel: t.meA11y(m.pet.name) }}
            // Toi : au centre de ta zone, même quand Minimoa+ regarde ailleurs (sauf ville choisie : tu y es « sans bouger »).
            mePosition={cityActive ? undefined : (m.identity.location.zone?.center ?? undefined)}
            blurred={blurred}
            pins={q.pins.map((p) => {
              const n = people.byId.get(p.user.id);
              const band = n?.band ? chemin.carte.band[n.band] : '';
              const hot = !!n?.presented;
              return {
                key: p.user.id,
                position: p.position,
                pet: p.user.pet,
                label: band ? chemin.carte.pin(p.user.displayName, band) : p.user.displayName,
                hot,
                // Sur la carte, le serveur n'envoie que la vignette très floue (`face: 'blurred'`, décision 7), ou rien
                // (`hidden`) : l'épingle montre alors le minimoa. Pastille verte s'il est venu aujourd'hui.
                photo: p.user.face === 'hidden' ? null : p.user.avatarUrl,
                blurred: p.user.face === 'blurred',
                online: p.activeToday ?? false,
                accessibilityLabel: hot ? chemin.carte.pinA11yHot(p.user.displayName, band) : t.pinA11y(p.user.pet.name, p.user.displayName),
                selected: p.user.id === selected,
                onPress: () => select(p.user.id),
              };
            })}
          />
        )}
        badge={beyond && !current ? <Sticker label={beyond.label.toLocaleUpperCase()} tone="pink" rotate={5} font="display" /> : undefined}
        bottom={fiche ?? undefined}
        sheet={
          <PeopleSheet
            title={sheetTitle}
            subtitle={v.sheetNote}
            hidden={!!current}
            expandA11y={v.expandA11y}
            collapseA11y={v.collapseA11y}
            onVisibleChange={setSheetVisible}
          >
            <QuartierList me={m} people={people} onSelect={select} waveBlock={waveBlock} header={banners} footer={footer} plusOffer={plusOffer} />
          </PeopleSheet>
        }
        sheetVisible={current ? 0 : sheetVisible}
      />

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
              onPress={() => city.clear.mutate(undefined, { onSuccess: () => (recenter(), setCitySheet(false)) })}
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
            city.choose.mutate(
              { label: t.cities[c.id], latitude: c.latitude, longitude: c.longitude },
              { onSuccess: () => (recenter(), setCitySheet(false)) },
            );
          }}
        />
        {city.choose.isError ? <Banner tone="error" text={t.cityError} /> : null}
      </SheetTemplate>
    </ScreenMotion>
  );
}
