/**
 * Poser un plan (V7-Poser), en une feuille : le titre (60 caractères, modéré : un refus donne la vraie raison), quand
 * (« Ce soir », samedi et dimanche à partir du jeudi ; l'heure au moins 1 h 30 à l'avance), où (un lieu public de la
 * liste, jamais chez quelqu'un), combien (2 à 6, toi compris), « Entre filles » (visible des femmes et des personnes
 * non binaires, proposé à elles seules). Un seul bouton : « Poser le plan ». Plan de la semaine déjà posé : l'écran
 * `limite` (Minimoa+ : un par jour).
 */
import { ApiError } from '@blowy/api-client';
import type { PlaceItem } from '@blowy/contract';
import { PLAN_CAPACITY_MAX, PLAN_CAPACITY_MIN, PLAN_TITLE_MAX, PLAN_TITLE_MIN, type PlanDayChoice } from '@blowy/domain';
import {
  Banner,
  Button,
  ChipChoice,
  ChoiceGrid,
  Header,
  IconButton,
  ListRow,
  NoteField,
  NoticePanel,
  PlaceRow,
  ScreenTemplate,
  SheetTemplate,
  Stack,
  Stepper,
  Text,
  TextField,
  Title,
  TrustLine,
} from '@blowy/ui';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { useMe } from '@/features/me';
import { clampCapacity, defaultTime, parseTime, PLACE_OBJET, poseDays, poseTimes, usePlaces, usePosePlan } from '@/features/plans';
import { openPlus } from '@/features/plus';
import { plans as t } from '@/locales/plans';

export default function PoseScreen() {
  const router = useRouter();
  const me = useMe().data;
  const pose = usePosePlan();
  const [now] = useState(() => new Date());
  const days = useMemo(() => poseDays(now), [now]);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState<PlanDayChoice | null>(days[0] ?? null);
  const times = useMemo(() => (day ? poseTimes(now, day) : []), [now, day]);
  const [time, setTime] = useState<string | null>(null);
  const [place, setPlace] = useState<PlaceItem | null>(null);
  const [capacity, setCapacity] = useState(PLAN_CAPACITY_MAX);
  const [womenOnly, setWomenOnly] = useState(false);
  const [step, setStep] = useState<'form' | 'places'>('form');
  const [timeSheet, setTimeSheet] = useState(false);
  const [q, setQ] = useState('');
  const places = usePlaces(q);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/quartier'));
  const chosenTime = time && times.includes(time) ? time : defaultTime(times);
  const canWomenOnly = me?.identity.gender === 'femme' || me?.identity.gender === 'non_binaire';
  const limits = me?.plans?.limits;
  const refused = pose.error instanceof ApiError && pose.error.code === 'title_refused' ? pose.error.message : null;
  const limitHit = (limits && !limits.canPose) || (pose.error instanceof ApiError && pose.error.code === 'plan_limit');
  const header = <Header backVariant="white" onBack={close} backGlyph="close" backLabel={t.poser.close} />;
  const timeLabel = (v: string) => {
    const { hour, minute } = parseTime(v);
    return t.clock(hour, minute);
  };

  // ── Plan de la semaine déjà posé ────────────────────────────────────────
  if (limitHit) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={header}>
          <NoticePanel
            pet={me ? { species: me.pet.species, outfit: me.pet.outfit } : null}
            title={t.poser.limitTitle}
            text={t.poser.limitText(me?.pet.name ?? '')}
            linkLabel={limits?.posePer === 'week' ? t.poser.limitPlus : undefined}
            onLink={limits?.posePer === 'week' ? () => openPlus('generic') : undefined}
          />
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  // ── Choisir un lieu public ──────────────────────────────────────────────
  if (step === 'places') {
    return (
      <ScreenMotion>
        <ScreenTemplate header={<Header backVariant="white" onBack={() => setStep('form')} backLabel={t.poser.back} title={t.poser.wherePick} />}>
          <Stack gap={10}>
            <TextField value={q} onChangeText={setQ} placeholder={t.poser.search} accessibilityLabel={t.poser.search} autoCorrect={false} />
            {(places.data?.places ?? []).map((p) => (
              <PlaceRow
                key={p.id}
                title={`${p.name} · ${t.kind[p.kind]}`}
                subtitle={t.band[p.band]}
                objet={PLACE_OBJET[p.kind]}
                note={p.minTable === 3 ? t.poser.minTable(3) : null}
                onPress={() => {
                  setPlace(p);
                  setCapacity((c) => Math.max(c, p.minTable));
                  setStep('form');
                }}
              />
            ))}
            {places.data && places.data.places.length === 0 ? <Text muted>{t.poser.noPlaces}</Text> : null}
            {places.isError ? <Banner tone="error" text={t.poser.error} actionLabel={t.quartier.retry} onAction={() => void places.refetch()} /> : null}
            <TrustLine text={t.poser.placesTrust} />
          </Stack>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const trimmed = title.trim();
  const ready = trimmed.length >= PLAN_TITLE_MIN && !!day && !!chosenTime && !!place;
  const submit = () => {
    if (!ready || !day || !chosenTime || !place) return;
    pose.mutate(
      { title: trimmed, day, time: chosenTime, placeId: place.id, capacity, ...(canWomenOnly && womenOnly ? { womenOnly: true } : {}) },
      { onSuccess: (plan) => router.replace({ pathname: '/plan/[id]', params: { id: plan.id } }) },
    );
  };

  return (
    <ScreenMotion>
      <ScreenTemplate
        header={<Header right={<IconButton glyph="close" variant="white" label={t.poser.close} onPress={close} />} />}
        footer={<Button label={t.poser.submit} block variant={ready ? 'accent' : 'off'} disabled={!ready} loading={pose.isPending} onPress={submit} />}
      >
        <Stack gap={14}>
          <Title text={t.poser.title} variant="h1" />
          <NoteField label={t.poser.titleLabel} value={title} onChangeText={setTitle} placeholder={t.poser.titlePlaceholder} maxLength={PLAN_TITLE_MAX} />
          <Stack align="flex-end">
            <Text size={14} muted>
              {t.poser.count(title.length, PLAN_TITLE_MAX)}
            </Text>
          </Stack>
          {refused ? <Banner tone="error" title={t.poser.refusedTitle} text={refused} /> : null}
          <ListRow
            title={t.poser.when}
            right={chosenTime ? <Text variant="bodyBold">{timeLabel(chosenTime)}</Text> : null}
            chevron={times.length > 1}
            onPress={times.length > 1 ? () => setTimeSheet(true) : undefined}
            accessibilityLabel={chosenTime ? t.poser.timeA11y(timeLabel(chosenTime)) : t.poser.when}
          />
          <ChipChoice options={days.map((d) => ({ key: d, label: t.poser.day[d] }))} selected={day} onSelect={(d) => (setDay(d), setTime(null))} />
          <Text variant="bodyBold" size={17}>
            {t.poser.where}
          </Text>
          <PlaceRow
            title={place ? `${place.name} · ${t.kind[place.kind]}` : t.poser.wherePick}
            subtitle={place ? t.band[place.band] : t.poser.placesTrust}
            objet={place ? PLACE_OBJET[place.kind] : 'punaise'}
            note={place?.minTable === 3 ? t.poser.minTable(3) : null}
            onPress={() => setStep('places')}
          />
          <Text variant="bodyBold" size={17}>
            {t.poser.how}
          </Text>
          <Stepper
            label={t.poser.seats(capacity)}
            onLess={() => setCapacity((c) => clampCapacity(c - 1))}
            onMore={() => setCapacity((c) => clampCapacity(c + 1))}
            lessLabel={t.poser.less}
            moreLabel={t.poser.more}
            canLess={capacity > Math.max(PLAN_CAPACITY_MIN, place?.minTable ?? PLAN_CAPACITY_MIN)}
            canMore={capacity < PLAN_CAPACITY_MAX}
          />
          {canWomenOnly ? <ListRow title={t.poser.womenOnly} subtitle={t.poser.womenOnlyText} switchValue={womenOnly} onSwitchChange={setWomenOnly} /> : null}
          {pose.isError && !refused ? <Banner tone="error" text={errorText(pose.error, t.poser.error, t.poser.errors)} onClose={() => pose.reset()} /> : null}
          <TrustLine text={t.poser.trust} />
        </Stack>
      </ScreenTemplate>
      <SheetTemplate visible={timeSheet} onClose={() => setTimeSheet(false)} title={t.poser.timeTitle} closeLabel={t.poser.done} scroll>
        <ChoiceGrid
          items={times.map((v) => ({ key: v, label: timeLabel(v) }))}
          selected={chosenTime}
          onSelect={(v) => {
            setTime(v);
            setTimeSheet(false);
          }}
        />
      </SheetTemplate>
    </ScreenMotion>
  );
}
