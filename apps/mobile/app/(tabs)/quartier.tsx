/**
 * Onglet Quartier (V7-Quartier, docs/adr/0001-plans.md) : les plans de ta zone, ce soir ou ce week-end, sur la carte
 * ou en liste. En haut, trois pilules : ta zone (feuille des villes ; les autres avec Minimoa+), l'autre moment,
 * « Liste ». La carte du plan choisi flotte seule à 12 pt au-dessus de la barre d'onglets, avec un seul bouton
 * (« J’en suis ») ; « Poser un plan » flotte au-dessus. Sans position : « Activer » (refusé : choisir sa ville) ; hors
 * des cinq villes : la plus proche ; rien : « Poser le premier plan ». Les épingles sont posées sur des points décalés
 * par le serveur, jamais sur le lieu ; aucune distance exacte. VoiceOver : la liste s'ouvre d'elle-même.
 */
import { ApiError } from '@blowy/api-client';
import type { PlanCard } from '@blowy/contract';
import { distanceKm, PLAN_CITIES, type PlanCity } from '@blowy/domain';
import {
  Greeting,
  announce,
  Banner,
  Button,
  ListRow,
  MapPill,
  NoticePanel,
  StatusLine,
  PlanFloatCard,
  PlanRow,
  QuartierTemplate,
  SheetTemplate,
  Skeleton,
  Stack,
  Text,
} from '@blowy/ui';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl } from 'react-native';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { AreaSheet, CITIES, useArea, useFreshPosition } from '@/features/map';
import { useMe } from '@/features/me';
import {
  cardFaces,
  cityChoices,
  livePlans,
  mapPlans,
  PLACE_OBJET,
  planInfo,
  quartierState,
  useJoinPlan,
  usePlansHome,
} from '@/features/plans';
import { PlanMapLayer } from '@/features/plans/PlanMapLayer';
import { openPlus } from '@/features/plus';
import { useScreenReader } from '@/features/plans/useScreenReader';
import { plans as t } from '@/locales/plans';
import { accueil } from '@/locales/accueil';
import { isEvening } from '@/features/home';

export default function QuartierScreen() {
  const router = useRouter();
  const me = useMe();
  const m = me.data;
  const location = useFreshPosition(m);
  const area = useArea();
  const reader = useScreenReader();
  const [moment, setMoment] = useState<'tonight' | 'weekend'>('tonight');
  // Ville demandée : `cityId` (villes ouvertes), ou `city` pour une ancienne API (cinq villes).
  const [city, setCity] = useState<{ id: string; legacy: boolean } | undefined>(undefined);
  const [listChoice, setListChoice] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [citySheet, setCitySheet] = useState(false);
  const [areaSheet, setAreaSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasZone = !!m?.identity.location.zone;
  const home = usePlansHome(
    { moment, ...(city ? (city.legacy ? { city: city.id as PlanCity } : { cityId: city.id }) : {}) },
    !!m && hasZone,
  );
  const join = useJoinPlan();
  const h = home.data;
  const listView = listChoice ?? reader;
  const pet = m?.pet;

  const pins = useMemo(() => (h ? mapPlans(h) : []), [h]);
  const mineIds = useMemo(() => new Map(livePlans(h?.mine ?? []).map((p) => [p.id, p.my])), [h]);
  // Le plan choisi : celui qu'on a touché, sinon celui que le minimoa met en avant, sinon le premier.
  const current: PlanCard | null =
    (selected ? pins.find((p) => p.id === selected) : null) ??
    (h?.featured ? pins.find((p) => p.id === h.featured?.plan.id) : undefined) ??
    pins[0] ??
    null;
  useEffect(() => {
    if (selected && !pins.some((p) => p.id === selected)) setSelected(null);
  }, [pins, selected]);

  const openPlan = (id: string) => router.push({ pathname: '/plan/[id]', params: { id } });
  const pose = () => router.push('/plan/poser');
  const refresh = async () => {
    setRefreshing(true);
    await home.refetch();
    setRefreshing(false);
  };
  // Relu au retour sur l'onglet seulement si la liste a plus de 30 s (limite de l'API : 60 lectures par minute).
  useFocusEffect(
    useCallback(() => {
      if (home.dataUpdatedAt && Date.now() - home.dataUpdatedAt > 30_000 && !home.isFetching)
        void home.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [home.dataUpdatedAt]),
  );

  // ── Chargement, erreur ──────────────────────────────────────────────────
  if (!m || (hasZone && !h)) {
    const failed = me.isError || home.isError;
    return (
      <ScreenMotion>
        <QuartierTemplate
          map={null}
          pills={null}
          list={
            failed ? (
              home.error instanceof ApiError && home.error.code === 'rate_limited' ? (
                // Trop de relectures : on le dit, sans bouton pour insister ; le prochain retour sur l'écran relit.
                <Banner tone="info" text={t.quartier.slowDown} />
              ) : (
                <Banner
                  tone="error"
                  title={t.quartier.loadError}
                  text={t.quartier.loadErrorText}
                  actionLabel={t.quartier.retry}
                  onAction={() => void Promise.all([me.refetch(), home.refetch()])}
                />
              )
            ) : (
              <Stack gap={12}>
                <Skeleton height={48} width="70%" radius="md" />
                <Skeleton height={88} radius="lg" />
                <Skeleton height={88} radius="lg" />
              </Stack>
            )
          }
        />
      </ScreenMotion>
    );
  }

  const ownCity = !city;
  const state = h ? quartierState(h, hasZone, ownCity) : 'noLocation';
  const center = m.identity.location.zone?.center ?? { latitude: 48.86, longitude: 2.35 };
  const radiusKm = m.identity.location.zone?.radiusKm ?? 1.5;
  const otherMoment = moment === 'tonight' ? 'weekend' : 'tonight';
  const momentLabel = moment === 'tonight' ? t.tonight : t.weekend;

  // ── Sans position ───────────────────────────────────────────────────────
  if (state === 'noLocation') {
    const denied = location.permission?.status === 'denied' && !location.permission.canAskAgain;
    const failed = location.result === 'denied' || denied;
    return (
      <ScreenMotion>
        <QuartierTemplate
          map={<PlanMapLayer center={center} radiusKm={radiusKm} pins={[]} decorOnly />}
          pills={null}
          panel={
            <NoticePanel
              pet={pet ? { species: pet.species, outfit: pet.outfit } : null}
              title={t.quartier.noLocationTitle(pet?.name ?? '')}
              text={failed ? t.quartier.deniedText : t.quartier.noLocationText}
              actionLabel={failed ? t.quartier.chooseCity : t.quartier.enable}
              loading={location.sending}
              onAction={
                failed ? () => setAreaSheet(true) : () => void location.enable().catch(() => undefined)
              }
            />
          }
        />
        <AreaSheet
          visible={areaSheet}
          onClose={() => setAreaSheet(false)}
          current={m.identity.location.manualArea?.label ?? null}
        />
      </ScreenMotion>
    );
  }

  // ── Hors des villes ouvertes : la plus proche ───────────────────────────────
  if (state === 'outside') {
    return (
      <ScreenMotion>
        <QuartierTemplate
          map={<PlanMapLayer center={center} radiusKm={radiusKm} pins={[]} decorOnly />}
          pills={null}
          panel={
            <Stack gap={4}>
              <Text variant="bodyBold" size={22} accessibilityRole="header">
                {t.quartier.outsideTitle}
              </Text>
              <Text size={16} muted>
                {t.quartier.outsideText}
              </Text>
              {/* Les villes ouvertes et leur centre (API) ; sinon les cinq villes connues de l'app. */}
              {(h?.openCities?.some((c) => c.center)
                ? (h.openCities ?? []).flatMap((c) =>
                    c.center
                      ? [
                          {
                            id: c.id,
                            name: c.name,
                            latitude: c.center.latitude,
                            longitude: c.center.longitude,
                          },
                        ]
                      : [],
                  )
                : PLAN_CITIES.flatMap((id) => {
                    const c = CITIES.find((x) => x.id === id);
                    return c
                      ? [{ id, name: t.cities[id], latitude: c.latitude, longitude: c.longitude }]
                      : [];
                  })
              )
                // « Choisis la plus proche » : la plus proche du point de la personne en premier (aucune distance affichée).
                .map((c) => ({
                  ...c,
                  d: m.identity.location.zone
                    ? distanceKm(
                        {
                          lat: m.identity.location.zone.center.latitude,
                          lng: m.identity.location.zone.center.longitude,
                        },
                        { lat: c.latitude, lng: c.longitude },
                      )
                    : 0,
                }))
                .sort((a, b) => a.d - b.d)
                .map((c, i) => (
                  <ListRow
                    key={c.id}
                    title={c.name}
                    chevron
                    divider={i > 0}
                    disabled={area.isPending}
                    onPress={() =>
                      area.mutate({ label: c.name, latitude: c.latitude, longitude: c.longitude })
                    }
                  />
                ))}
              {area.isError ? (
                <Banner tone="error" text={errorText(area.error, t.quartier.cityError)} />
              ) : null}
            </Stack>
          }
        />
      </ScreenMotion>
    );
  }

  if (!h) return null;
  const mineOf = (id: string) => mineIds.get(id) ?? null;

  const pills = (
    <>
      <MapPill
        label={h.zone.name}
        chevron
        onPress={() => setCitySheet(true)}
        accessibilityLabel={t.quartier.zoneA11y(h.zone.name)}
      />
    </>
  );
  const pillsEnd = (
    <>
      <MapPill
        label={t.weekend}
        quiet={moment === 'tonight'}
        selected={moment === 'weekend'}
        onPress={() => setMoment(otherMoment)}
        accessibilityLabel={t.quartier.momentA11y(moment === 'weekend' ? t.tonight : t.weekend)}
      />
      <MapPill
        label={t.quartier.list}
        glyph="list"
        selected={listView}
        onPress={() => setListChoice(!listView)}
        accessibilityLabel={listView ? t.quartier.mapA11y : t.quartier.listA11y}
      />
    </>
  );
  const fab = <Button label={t.quartier.pose} icon="plus" onPress={pose} />;

  // ── La carte du plan choisi ─────────────────────────────────────────────
  const card = current
    ? (() => {
        const my = mineOf(current.id);
        const info = planInfo(current);
        const action =
          my === 'host' || my === 'pending' || my === 'confirmed' ? (
            // Un statut, pas un bouton : la carte entière ouvre la fiche.
            <StatusLine
              label={
                my === 'host'
                  ? t.quartier.yours
                  : my === 'confirmed'
                    ? t.quartier.confirmed
                    : t.quartier.joined
              }
            />
          ) : (
            <Button
              label={t.quartier.join}
              block
              loading={join.isPending && join.variables === current.id}
              onPress={() =>
                join.mutate(current.id, {
                  onSuccess: (plan) => {
                    announce(t.plan.joinedA11y(plan.title));
                    openPlan(plan.id);
                  },
                  onError: (e) => {
                    if (e instanceof ApiError && e.code === 'photo_required')
                      router.push({ pathname: '/verif', params: { next: '/quartier' } });
                  },
                })
              }
            />
          );
        return (
          <Stack gap={8}>
            {/*
              Un seul bloc flotte en plus de la carte du plan (« Poser un plan », maquette V7-Quartier) : la phrase du
              minimoa vit dans la carte ; la photo manquante se demande à « J’en suis » (photo_required → /verif).
              Seule une erreur d'action, passagère, s'ajoute.
            */}
            {join.isError ? (
              <Banner
                tone="error"
                text={errorText(join.error, t.quartier.joinError, t.plan.errors)}
                onClose={() => join.reset()}
              />
            ) : null}
            <PlanFloatCard
              title={current.title}
              info={info}
              seats={cardFaces(current)}
              seatsA11y={t.seatsA11y(current.seatsTaken, current.capacity)}
              action={action}
              onOpen={() => openPlan(current.id)}
              openA11y={t.quartier.openPlan(current.title)}
              says={
                h?.featured && h.featured.plan.id === current.id && pet
                  ? { pet, line: h.featured.line }
                  : undefined
              }
              tint={current.place.kind}
              objet={PLACE_OBJET[current.place.kind]}
            />
          </Stack>
        );
      })()
    : null;

  // ── Vue liste ───────────────────────────────────────────────────────────
  const list = listView ? (
    <Stack gap={4}>
      <Text variant="bodyBold" size={18} accessibilityRole="header">
        {t.quartier.section(momentLabel, pins.length)}
      </Text>
      {pins.length === 0 ? (
        <Text size={16} muted>
          {moment === 'tonight' ? t.quartier.empty : t.quartier.emptyWeekend}
        </Text>
      ) : null}
      {pins.map((p, i) => (
        <PlanRow
          key={p.id}
          title={p.title}
          info={planInfo(p)}
          objet={PLACE_OBJET[p.place.kind]}
          seats={cardFaces(p)}
          seatsA11y={t.seatsA11y(p.seatsTaken, p.capacity)}
          featured={p.featured}
          divider={i < pins.length - 1}
          onPress={() => openPlan(p.id)}
          accessibilityLabel={t.quartier.pinA11y(p.title, planInfo(p), p.featured)}
        />
      ))}
      {pins.length === 0 ? <Button label={t.quartier.poseFirst} variant="link" onPress={pose} /> : null}
    </Stack>
  ) : undefined;

  const empty = state === 'empty' || pins.length === 0;
  const choices = cityChoices(h);
  const mine = m.identity.location.chosenCity ? null : choices.list.find((c) => c.mine);

  return (
    <ScreenMotion>
      <QuartierTemplate
        wash={pet?.species}
        greeting={
          <Greeting
            text={accueil.greet(isEvening(), m.displayName)}
            line={t.quartier.greetLine(pins.length, moment === 'weekend') || null}
          />
        }
        pills={pills}
        pillsEnd={pillsEnd}
        list={list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
        fab={empty && !listView ? undefined : fab}
        card={listView || empty ? undefined : card}
        panel={
          !listView && empty ? (
            <NoticePanel
              title={moment === 'tonight' ? t.quartier.empty : t.quartier.emptyWeekend}
              text={h.neighbors ? t.quartier.neighbors(pet?.name ?? '', h.neighbors) : undefined}
              actionLabel={t.quartier.poseFirst}
              onAction={pose}
            />
          ) : undefined
        }
        map={(frame) => (
          <PlanMapLayer
            center={center}
            radiusKm={radiusKm}
            meLabel={ownCity ? t.quartier.me : null}
            insetTop={frame.top}
            insetBottom={frame.bottom}
            moreLabel={t.quartier.moreInList}
            onMore={() => setListChoice(true)}
            pins={pins.map((p) => ({
              key: p.id,
              position: p.spot,
              title: p.title,
              info: planInfo(p),
              hostPet: p.hostPet,
              featured: p.featured,
              selected: current?.id === p.id,
              onPress: () => setSelected(p.id),
              accessibilityLabel: t.quartier.pinA11y(p.title, planInfo(p), p.featured),
            }))}
          />
        )}
      />
      <SheetTemplate
        visible={citySheet}
        onClose={() => setCitySheet(false)}
        title={t.quartier.citiesTitle}
        closeLabel={t.quartier.close}
      >
        {choices.list
          .filter((c) => c.mine)
          .map((c) => (
            <ListRow
              key={c.id}
              title={mine && c.id === mine.id && ownCity ? `${c.name} · ${h.zone.name}` : c.name}
              right={<Text muted>{t.quartier.free}</Text>}
              onPress={() => {
                setCity(undefined);
                setCitySheet(false);
              }}
            />
          ))}
        {choices.list.some((c) => !c.mine) ? (
          <Text variant="bodyBold" size={15} muted>
            {t.quartier.withPlus}
          </Text>
        ) : null}
        {choices.list
          .filter((c) => !c.mine)
          .map((c, i) => (
            <ListRow
              key={c.id}
              title={c.name}
              chevron
              divider={i > 0}
              onPress={() => {
                setCitySheet(false);
                if (c.open) setCity({ id: c.id, legacy: choices.legacy });
                else openPlus('change_city');
              }}
            />
          ))}
      </SheetTemplate>
    </ScreenMotion>
  );
}
