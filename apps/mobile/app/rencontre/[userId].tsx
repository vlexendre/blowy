/**
 * Une présentation ou un bonjour reçu (W-Presente, W-C2) : les deux minimoas, « 86 % même vision » seulement avec son
 * explication, la carte de la personne (visage flou, prénom et âge, où), trois points communs et la différence,
 * « Passer » / « Dire bonjour » (ou « Pas cette fois » / « Accepter »). Toucher la carte de la personne : signaler ou
 * bloquer. Bonjour parti : les deux minimoas et la main de verre, « Retour à Nino ».
 */
import type { Person } from '@blowy/contract';
import {
  Banner,
  Chip,
  EmptyState,
  Header,
  HelloSentTemplate,
  PresentTemplate,
  ScreenTemplate,
  SettingsSection,
  SheetTemplate,
  Skeleton,
  Stack,
} from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { SheetScreen } from '@/core';
import {
  isWaveLimit,
  useAcceptEncounter,
  useDeclineEncounter,
  useEncounter,
  useWave,
  useWaveBlock,
} from '@/features/encounters';
import { ConfirmSheet, errorText, ReportSheet } from '@/features/links';
import { usePet } from '@/features/pet';
import { useBlock } from '@/features/safety';
import { chats as chatsText, options as optionsText } from '@/locales/chats';
import { rencontre as t, rencontres as listText } from '@/locales/rencontres';
import { ui } from '@/locales/ui';

type Sheet = 'menu' | 'report' | 'block' | null;

export default function RencontreScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const encounter = useEncounter(userId);
  const pet = usePet();
  const wave = useWave();
  const accept = useAcceptEncounter();
  const decline = useDeclineEncounter();
  const block = useBlock();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [reported, setReported] = useState(false);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/rencontres'));
  const { incoming, suggestion } = encounter;
  const person: Person | null = incoming?.from ?? suggestion?.user ?? null;
  const compat = incoming?.compatibility ?? suggestion?.compatibility ?? 0;
  // Le pourcentage ne s'affiche jamais sans son explication (3 points communs, 1 différence).
  const explanation = incoming?.explanation ?? suggestion?.explanation ?? null;
  const via = suggestion
    ? suggestion.via === 'friend_of_friend'
      ? listText.via.friend_of_friend(suggestion.mutualName)
      : listText.via[suggestion.via]()
    : null;
  const myPet = pet.data?.pet;
  const myPetName = myPet?.name ?? chatsText.yourPet;
  // Trop de coucous : bouton désactivé et une explication, pas un écran d'erreur.
  const waveBlock = useWaveBlock(wave.error);
  const error = (isWaveLimit(wave.error) ? null : wave.error) ?? accept.error ?? decline.error;

  const header = (
    <Header
      onBack={back}
      backLabel={t.back}
      center={via ? <Chip label={via} tone="glass" size="sm" /> : undefined}
      right={
        person && explanation ? (
          <Chip
            label={ui.closeness(compat)}
            tone="accent"
            size="sm"
            accessibilityLabel={ui.closeness(compat)}
          />
        ) : undefined
      }
    />
  );

  if (!person) {
    return (
      <SheetScreen onClose={back} closeLabel={t.back}>
        <ScreenTemplate header={header} background="violet">
          {/* Acceptée ou refusée à l'instant : on part déjà, pas de « plus là » pendant une image. */}
          {accept.isSuccess || decline.isSuccess ? null : encounter.isPending ? (
            <Stack top={6}>
              <Skeleton height={240} radius="xl" />
              <Skeleton height={120} radius="lg" />
            </Stack>
          ) : encounter.isError ? (
            <Banner
              tone="error"
              title={listText.loadError}
              text={encounter.error.message}
              actionLabel={listText.retry}
              onAction={() => void encounter.refetch()}
            />
          ) : (
            <EmptyState
              peek
              mood="triste"
              title={t.goneTitle}
              text={t.goneText}
              actionLabel={t.goneAction}
              onAction={() => router.replace('/(tabs)/rencontres')}
            />
          )}
        </ScreenTemplate>
      </SheetScreen>
    );
  }

  // W-C2 : bonjour parti (à l'instant ou plus tôt) : l'écran le dit, et ce qui se passe ensuite.
  if (!incoming && (suggestion?.waved || wave.isSuccess)) {
    return (
      <SheetScreen onClose={back} closeLabel={t.back}>
        <HelloSentTemplate
          me={myPet ? { species: myPet.species, outfit: myPet.outfit, label: t.me(myPetName) } : null}
          them={{ species: person.pet.species, outfit: person.pet.outfit, label: t.them(person.pet.name, person.displayName) }}
          title={t.sentTitle}
          text={t.sentText(person.displayName, myPetName)}
          actionLabel={t.backTo(myPetName)}
          onAction={() => router.replace('/(tabs)/pet')}
        />
      </SheetScreen>
    );
  }

  return (
    <SheetScreen onClose={back} closeLabel={t.back}>
      {(close) => (
      <>
      <PresentTemplate
        kicker={incoming ? t.theySay(person.pet.name) : t.presents(myPetName)}
        title={t.pair(person.pet.name, person.displayName)}
        me={myPet ? { species: myPet.species, outfit: myPet.outfit, label: t.me(myPetName) } : null}
        them={{ species: person.pet.species, outfit: person.pet.outfit, label: t.them(person.pet.name, person.displayName) }}
        // Le pourcentage ne s'affiche qu'avec son explication (les points communs, dessous).
        match={explanation ? { value: t.percent(compat), label: t.sameLifeShort, accessibilityLabel: t.sameLife(compat) } : null}
        person={{
          name: person.displayName,
          line: t.personLine(via ?? listText.via.nearby()),
          blurredUrl: person.face === 'blurred' ? person.avatarUrl : null,
          // Signaler ou bloquer (Apple 1.2) : derrière la carte de la personne, sans bouton de plus.
          onPress: () => setSheet('menu'),
          accessibilityHint: t.safetyHint,
        }}
        common={explanation ? explanation.common.map((c) => c.text) : []}
        explore={explanation?.explore.text ?? null}
        note={explanation ? null : t.unknownVision}
        secondary={
          incoming
            ? {
                label: t.decline,
                onPress: () => {
                  // Optimiste : la rencontre quitte la liste tout de suite, on n'attend pas l'API pour revenir.
                  decline.mutate(incoming.id);
                  close();
                },
                disabled: accept.isPending,
              }
            : { label: t.pass, onPress: close }
        }
        primary={
          incoming
            ? { label: listText.accept, onPress: () => accept.mutate(incoming.id, { onSuccess: (link) => router.replace(`/link/${link.id}`) }), loading: accept.isPending, disabled: decline.isPending }
            : { label: t.sayHi, onPress: () => wave.mutate(person.id), loading: wave.isPending, disabled: !!waveBlock }
        }
        below={
          <>
            {waveBlock && !incoming ? <Banner tone="info" text={waveBlock} /> : null}
            {error ? <Banner tone="error" text={errorText(error, listText.actionError)} /> : null}
            {reported ? <Banner tone="success" text={optionsText.reportDone} onClose={() => setReported(false)} closeLabel={optionsText.close} /> : null}
          </>
        }
      />
        <SheetTemplate
          visible={sheet === 'menu'}
          onClose={() => setSheet(null)}
          title={t.safetyTitle}
          closeLabel={optionsText.close}
        >
          <SettingsSection
            rows={[
              {
                key: 'report',
                title: optionsText.report(person.displayName),
                subtitle: optionsText.reportSub,
                onPress: () => setSheet('report'),
                chevron: true,
              },
              {
                key: 'block',
                title: optionsText.block(person.displayName),
                subtitle: optionsText.blockSub,
                onPress: () => setSheet('block'),
                destructive: true,
              },
            ]}
          />
        </SheetTemplate>
        <ReportSheet
          visible={sheet === 'report'}
          onClose={() => setSheet(null)}
          userId={person.id}
          name={person.displayName}
          onDone={() => {
            setSheet(null);
            setReported(true);
          }}
        />
        <ConfirmSheet
          visible={sheet === 'block'}
          onClose={() => setSheet(null)}
          title={optionsText.blockTitle(person.displayName)}
          text={optionsText.blockText(person.displayName)}
          confirmLabel={optionsText.blockConfirm}
          loading={block.isPending}
          error={block.isError ? errorText(block.error, optionsText.error) : null}
          onConfirm={() =>
            block.mutate(person.id, {
              onSuccess: () => {
                setSheet(null);
                router.replace('/(tabs)/rencontres');
              },
            })
          }
        />
          </>
      )}
      </SheetScreen>
  );
}
