/**
 * Alertes (W-D3) : la carte « Nino te prévient pour » (présentation, bonjour, message, besoins, habitudes) et la note
 * des heures calmes et du plafond (valeurs du serveur) ; dessous, au même gabarit, les autres réglages réels (heure de
 * la séance, heures calmes, série, liens, groupes, offres) ; l'accord du téléphone quand il manque.
 * Les réglages vivent sur le serveur (`api.notifications`) : ils valent pour tous tes appareils.
 */
import type { NotificationKindDto, NotificationSettings } from '@blowy/contract';
import { MORNING_HOUR_MAX, MORNING_HOUR_MIN } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { Banner, Button, CardLabel, ChoiceGrid, ItemRow, ListTemplate, NightCard, NightSwitch, SheetTemplate, Skeleton, Text, Typo } from '@blowy/ui';
import { useState } from 'react';
import { Linking, Platform } from 'react-native';

import { ScreenMotion } from '@/core';
import { useNotificationSettings, usePushPermission, useUpdateNotificationSettings } from '@/features/notifications';
import { useMe } from '@/features/me';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { groupes } from '@/locales/groupes';
import { moi } from '@/locales/moi';

const t = moi.notifications;
const g = groupes.notifications;

/** Une ligne de la maquette peut porter plusieurs types (« Nouvelle rencontre, on te fait signe ») : allumée si tous le sont. */
type Row = { key: string; kinds: readonly NotificationKindDto[]; title: string; subtitle?: string };

const HOURS = Array.from({ length: MORNING_HOUR_MAX - MORNING_HOUR_MIN + 1 }, (_, i) => MORNING_HOUR_MIN + i);

export default function Notifications() {
  const settings = useNotificationSettings();
  const me = useMe();
  const update = useUpdateNotificationSettings();
  const { permission, ask } = usePushPermission();
  const [hourSheet, setHourSheet] = useState(false);
  const [quietSheet, setQuietSheet] = useState(false);
  const back = () => goBack('/moi/reglages');

  const petRows: Row[] = [
    { key: 'session', kinds: ['daily_challenge'], ...t.rows.daily_challenge },
    { key: 'streak', kinds: ['streak_in_danger'], ...t.rows.streak_in_danger },
  ];
  const linkRows: Row[] = [
    { key: 'encounters', kinds: ['new_encounter', 'waved'], ...t.rows.encounters },
    { key: 'messages', kinds: ['message'], ...t.rows.messages },
    { key: 'word', kinds: ['your_turn', 'link_in_danger'], ...t.rows.link_in_danger },
  ];

  // Groupes (spéc. §26) : vie perdue et groupe endormi tiennent sur une ligne.
  const groupRows: Row[] = [
    { key: 'group_invite', kinds: ['group_invite'], ...g.group_invite },
    { key: 'together', kinds: ['together_proposal'], ...g.together_proposal },
    { key: 'group_message', kinds: ['group_message'], ...g.group_message },
    { key: 'group_joined', kinds: ['group_joined'], ...g.group_joined },
    { key: 'group_lives', kinds: ['group_life_lost', 'group_asleep'], ...g.group_lives },
  ];


  const s = settings.data;
  const n = t.nuit;
  const petName = me.data?.pet.name ?? '';
  // W-D3 : la carte « Nino te prévient pour », cinq lignes (une ligne peut porter plusieurs types).
  const mainRows: Row[] = [
    { key: 'encounter', kinds: ['new_encounter'], ...n.rows.encounter },
    { key: 'waved', kinds: ['waved'], ...n.rows.waved },
    { key: 'message', kinds: ['message', 'group_message'], ...n.rows.message },
    { key: 'needs', kinds: ['needs_out'], ...n.rows.needs },
    { key: 'habits', kinds: ['habit_proof'], ...n.rows.habits },
  ];
  const rowOf = (st: NotificationSettings, r: Row) => {
    const on = r.kinds.every((k) => st.kinds[k] !== false);
    return (
      <ItemRow
        key={r.key}
        title={r.title}
        subtitle={r.subtitle}
        right={<NightSwitch value={on} onValueChange={(v) => update.mutate({ kinds: Object.fromEntries(r.kinds.map((k) => [k, v])) })} accessibilityLabel={r.title} />}
      />
    );
  };
  return (
    <ScreenMotion>
      <ListTemplate title={t.title} onBack={back} backLabel={common.back} flowBottom={60}>
        {!s ? (
          settings.isError ? (
            <Banner tone="error" title={t.loadError} text={settings.error.message} actionLabel={common.retry} onAction={() => void settings.refetch()} />
          ) : (
            <Skeleton height={330} radius="lg" />
          )
        ) : (
          <>
            {Platform.OS !== 'web' && permission === 'undetermined' ? (
              <Banner tone="info" title={t.permission.undetermined.title} text={t.permission.undetermined.text} actionLabel={t.permission.undetermined.action} onAction={() => void ask()} />
            ) : Platform.OS !== 'web' && permission === 'denied' ? (
              <Banner tone="info" title={t.permission.denied.title} text={t.permission.denied.text} actionLabel={t.permission.denied.action} onAction={() => void Linking.openSettings()} />
            ) : null}
            <NightCard paddingHorizontal={14} gap={2}>
              <CardLabel>{n.label(petName)}</CardLabel>
              {mainRows.map((r) => rowOf(s, r))}
            </NightCard>
            <Typo size={13} leading={1.45} color={kit.texte2} style={{ marginHorizontal: 8 }}>
              {n.note(s.quietHours.start, s.quietHours.end, s.dailyCap)}
            </Typo>
            {/* Hors maquette : les autres réglages réels du serveur, au même gabarit, sous la note. */}
            <NightCard paddingHorizontal={14} gap={2}>
              <CardLabel>{n.more}</CardLabel>
              <ItemRow title={t.morning.title} subtitle={t.morning.value(s.morningHour)} chevron onPress={() => setHourSheet(true)} />
              <ItemRow title={t.quiet.title} subtitle={t.quiet.value(s.quietHours.start, s.quietHours.end)} chevron onPress={() => setQuietSheet(true)} />
              {[...petRows, ...linkRows.filter((r) => r.key !== 'encounters' && r.key !== 'messages'), ...groupRows.filter((r) => r.key !== 'group_message')].map((r) => rowOf(s, r))}
              <ItemRow
                title={t.rows.marketing.title}
                subtitle={t.rows.marketing.subtitle}
                // Offres : accord explicite, désactivé par défaut (App Review 4.5.4).
                right={<NightSwitch value={s.marketing === true} onValueChange={(on) => update.mutate({ marketing: on })} accessibilityLabel={t.rows.marketing.title} />}
              />
            </NightCard>
          </>
        )}
        {update.isError ? <Banner tone="error" text={t.saveError} onClose={() => update.reset()} closeLabel={common.close} /> : null}
      </ListTemplate>
        <SheetTemplate visible={hourSheet} onClose={() => setHourSheet(false)} title={t.morningTitle} closeLabel={common.close}>
          <Text size={15} muted>
            {t.morningText}
          </Text>
          <ChoiceGrid
            items={HOURS.map((h) => ({ key: h, label: t.hour(h) }))}
            selected={s?.morningHour ?? null}
            onSelect={(h) => {
              update.mutate({ morningHour: h });
              setHourSheet(false);
            }}
          />
        </SheetTemplate>
        <SheetTemplate visible={quietSheet} onClose={() => setQuietSheet(false)} title={t.quiet.title} closeLabel={common.close} footer={<Button label={common.close} variant="ghost" onPress={() => setQuietSheet(false)} />}>
          <Text size={17}>{s ? t.quiet.text(s.quietHours.start, s.quietHours.end) : ''}</Text>
        </SheetTemplate>
    </ScreenMotion>
  );
}
