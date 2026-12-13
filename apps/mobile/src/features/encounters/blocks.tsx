/**
 * « Nino te présente quelqu'un » (cœur 1:1, en attendant le style validé de la maquette : composants existants).
 * - `PeopleOfDay` : « Ta personne du jour » de la fin de séance commune (`SeanceResult.people`) et de l'accueil ;
 *   « Faire signe » = `POST /v1/encounters/wave` ; vide : la raison de l'API (`peopleEmpty`).
 * - `EncountersBlock` : les coucous reçus (à accepter) et, si demandé, les présentations du jour (`GET /v1/encounters`) ;
 *   en tête de l'onglet Chats, les coucous seulement ; rien quand il n'y a rien.
 */
import type { CheminPerson, SeanceResult } from '@blowy/contract';
import { Banner, EncounterRow, EncounterSection, EncounterWaiting, Stack, SuggestionCard, Text } from '@blowy/ui';
import { router } from 'expo-router';
import { useState } from 'react';

import { errorText, timeLabel } from '@/features/links';
import { rencontres as t } from '@/locales/rencontres';

import { isWaveLimit, useAcceptEncounter, useDeclineEncounter, useLiveEncounters, useWave } from './index';

type PeopleEmpty = NonNullable<SeanceResult['peopleEmpty']>;

export function PeopleOfDay({ people, empty }: { people: readonly CheminPerson[]; empty?: PeopleEmpty | null }) {
  const wave = useWave();
  // Le résultat de la séance est figé : « Bonjour envoyé » se garde ici après la réponse de l'API.
  const [waved, setWaved] = useState<readonly string[]>([]);
  if (people.length === 0) {
    return empty ? (
      <Stack gap={4}>
        <Text variant="bodyBold" size={18} accessibilityRole="header">
          {empty.title}
        </Text>
        <Text size={15} muted>
          {empty.text}
        </Text>
      </Stack>
    ) : null;
  }
  return (
    <Stack gap={10}>
      <Text variant="bodyBold" size={18} accessibilityRole="header">
        {people[0]?.title}
      </Text>
      {people.map((p) => {
        const s = p.suggestion;
        const id = s.user.id;
        return (
          <SuggestionCard
            key={id}
            suggestion={{ ...s, waved: s.waved || waved.includes(id) }}
            ownerLabel={t.owner(s.user.displayName)}
            compatLabel={t.compat}
            waveLabel={t.wave(s.user.pet.name)}
            wavedLabel={t.waved}
            waving={wave.isPending && wave.variables === id}
            onWave={() => wave.mutate(id, { onSuccess: () => setWaved((w) => [...w, id]) })}
            openLabel={t.open}
            onOpen={() => router.push(`/rencontre/${id}`)}
            why={
              <Text size={15} muted>
                {p.line}
              </Text>
            }
          />
        );
      })}
      {wave.isError ? <Banner tone={isWaveLimit(wave.error) ? 'info' : 'error'} text={errorText(wave.error, t.actionError)} onClose={() => wave.reset()} /> : null}
    </Stack>
  );
}

/** `today` faux : les bonjours reçus seulement (onglet Chats ; les présentations du jour vivent dans Rencontres). */
export function EncountersBlock({ petName, today: showToday = true }: { petName: string; today?: boolean }) {
  const encounters = useLiveEncounters();
  const accept = useAcceptEncounter();
  const decline = useDeclineEncounter();
  const incoming = encounters.data?.incoming ?? [];
  const today = showToday ? (encounters.data?.suggestions ?? []) : [];
  if (incoming.length === 0 && today.length === 0) return null;
  const failed = accept.error ?? decline.error;
  return (
    <Stack gap={8}>
      {failed ? <Banner tone="error" text={errorText(failed, t.actionError)} onClose={() => (accept.reset(), decline.reset())} /> : null}
      {incoming.length > 0 ? <EncounterSection title={t.screen.waiting(incoming.length)} /> : null}
      {incoming.map((i) => (
        <EncounterWaiting
          key={i.id}
          person={i.from}
          title={t.screen.waitingTitle(i.from.displayName)}
          sub={t.screen.waitingSub(i.from.pet.name, petName, timeLabel(i.at))}
          reason={i.explanation?.common[0]?.text ?? null}
          declineLabel={t.decline}
          acceptLabel={t.screen.reply}
          openLabel={t.open}
          onOpen={() => router.push(`/rencontre/${i.from.id}`)}
          accepting={accept.isPending && accept.variables === i.id}
          declining={decline.isPending && decline.variables === i.id}
          onAccept={() => accept.mutate(i.id, { onSuccess: (link) => router.push(`/link/${link.id}`) })}
          onDecline={() => decline.mutate(i.id)}
        />
      ))}
      {today.length > 0 ? <EncounterSection title={t.screen.today(today.length)} /> : null}
      {today.map((s) => (
        <EncounterRow
          key={s.user.id}
          person={s.user}
          reason={s.intro}
          status={s.waved ? t.waved : undefined}
          onPress={() => router.push(`/rencontre/${s.user.id}`)}
        />
      ))}
    </Stack>
  );
}
