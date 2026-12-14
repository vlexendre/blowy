/**
 * « Nino te présente … » (V7-Presente, passe « chaleur ») : la personne du jour de la séance commune. Les points
 * communs viennent de l'API (`CheminPerson.together`, sinon `explanation.common`), la différence de
 * `explanation.explore` ; jamais leurs réponses. Au gabarit de W-Presente ; photo très floue faite par le serveur.
 * « Dire bonjour » = `POST /v1/encounters/wave` puis W-C2 ; « Passer » referme ; la carte de la personne ouvre
 * « Signaler ou bloquer ». Données : le résultat de la séance du jour (gardé sur
 * l'appareil), sinon les présentations du jour (`GET /v1/encounters`).
 */
import { Banner, Header, HelloSentTemplate, PresentTemplate, ScreenTemplate, SettingsSection, SheetTemplate, Text, announce } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { SheetScreen } from '@/core';
import { ConfirmSheet, errorText, ReportSheet } from '@/features/links';
import { useBlock } from '@/features/safety';
import { options as optionsText } from '@/locales/chats';
import { useEncounters, useWave } from '@/features/encounters';
import { usePet } from '@/features/pet';
import { useDailySeance, useSeanceResults, useSetAside, useSkipPerson } from '@/features/seance';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { etoiles } from '@/locales/etoiles';
import { plans } from '@/locales/plans';
import { rencontre as rt, rencontres } from '@/locales/rencontres';

const t = plans.chaleur;

export default function Presente() {
  // `suite` : premier bonjour de l'inscription (W-A8) : « Plus tard » et, après le bonjour, « Continuer » y mènent.
  const { userId, suite } = useLocalSearchParams<{ userId: string; suite?: string }>();
  const pet = usePet().data?.pet;
  const fromSeance = useSeanceResults((s) => Object.values(s.results).flatMap((r) => r.people ?? []).find((p) => p.suggestion.user.id === userId));
  const fromEncounters = useEncounters().data?.suggestions.find((s) => s.user.id === userId);
  const wave = useWave();
  const [sent, setSent] = useState(false);
  const seanceDay = useDailySeance().data?.day;
  const hide = useSetAside((st) => st.hide);
  const skip = useSkipPerson();
  const router = useRouter();
  const block = useBlock();
  const [sheet, setSheet] = useState<'menu' | 'report' | 'block' | null>(null);
  const [reported, setReported] = useState(false);
  const back = () => goBack('/(tabs)/pet');
  const s = fromSeance?.suggestion ?? fromEncounters;
  // « … » : signaler, bloquer (les mêmes actions que la fiche d'une rencontre).
  const header = (
    <Header
      backVariant="white"
      onBack={back}
      backLabel={common.back}
    />
  );
  const petName = pet?.name ?? '';

  if (!s) {
    return (
      <SheetScreen onClose={back} closeLabel={common.close}>
        <ScreenTemplate header={header} wash={pet?.species}>
          <Text muted>{t.gone}</Text>
        </ScreenTemplate>
      </SheetScreen>
    );
  }
  const name = s.user.displayName;
  const reasons = fromSeance?.together.points.length ? fromSeance.together.points : s.explanation.common.map((c) => c.text);
  const waved = sent || s.waved;
  if (waved) {
    return (
      <SheetScreen onClose={back} closeLabel={common.close}>
        <HelloSentTemplate
          me={pet ? { species: pet.species, outfit: pet.outfit, label: rt.me(petName) } : null}
          them={{ species: s.user.pet.species, outfit: s.user.pet.outfit, label: rt.them(s.user.pet.name, name) }}
          title={rt.sentTitle}
          text={rt.sentText(name, petName)}
          actionLabel={suite ? etoiles.first.cta : rt.backTo(petName)}
          // Inscription : la suite sait qu'un bonjour est vraiment parti (l'offre de fin d'inscription n'existe qu'alors).
          onAction={() => router.replace((suite ? `${suite}${suite.includes('?') ? '&' : '?'}waved=1` : '/(tabs)/pet') as never)}
        />
      </SheetScreen>
    );
  }
  return (
    <SheetScreen onClose={back} closeLabel={common.close}>
      {(close) => (
      <>
      <PresentTemplate
        kicker={rt.presents(petName)}
        title={rt.pair(s.user.pet.name, name)}
        me={pet ? { species: pet.species, outfit: pet.outfit, label: rt.me(petName) } : null}
        them={{ species: s.user.pet.species, outfit: s.user.pet.outfit, label: rt.them(s.user.pet.name, name) }}
        match={{ value: rt.percent(s.compatibility), label: rt.sameLifeShort, accessibilityLabel: rt.sameLife(s.compatibility) }}
        person={{
          name,
          line: rt.personLine(rencontres.via[s.via](s.mutualName)),
          blurredUrl: s.user.face === 'blurred' ? s.user.avatarUrl : null,
          onPress: () => setSheet('menu'),
          accessibilityHint: rt.safetyHint,
        }}
        common={reasons.slice(0, 3)}
        explore={s.explanation.explore.text}
        secondary={suite ? { label: etoiles.first.later, onPress: () => router.replace(suite as never) } : {
          label: rt.pass,
          onPress: () => {
            // Masquée tout de suite ; envoyée à l'API (réessai si l'envoi échoue), puis la séance est relue.
            const day = seanceDay ?? Object.entries(useSeanceResults.getState().results).find(([, r]) => r.people?.some((p) => p.suggestion.user.id === s.user.id))?.[0];
            if (day) hide(day, s.user.id);
            skip.mutate(s.user.id);
            close();
          },
        }}
        primary={{ label: rt.sayHi, loading: wave.isPending, onPress: () => wave.mutate(s.user.id, { onSuccess: () => (setSent(true), announce(t.helloSentLine)) }) }}
        below={
          <>
            {wave.isError ? <Banner tone="error" text={errorText(wave.error, rencontres.actionError)} /> : null}
            {reported ? <Banner tone="success" text={optionsText.reportDone} onClose={() => setReported(false)} closeLabel={optionsText.close} /> : null}
          </>
        }
      />
        <SheetTemplate visible={sheet === 'menu'} onClose={() => setSheet(null)} title={t.safety} closeLabel={optionsText.close}>
          <SettingsSection
            rows={[
              { key: 'report', title: optionsText.report(name), subtitle: optionsText.reportSub, onPress: () => setSheet('report'), chevron: true },
              { key: 'block', title: optionsText.block(name), subtitle: optionsText.blockSub, onPress: () => setSheet('block'), destructive: true },
            ]}
          />
        </SheetTemplate>
        <ReportSheet
          visible={sheet === 'report'}
          onClose={() => setSheet(null)}
          userId={s.user.id}
          name={name}
          onDone={() => {
            setSheet(null);
            setReported(true);
          }}
        />
        <ConfirmSheet
          visible={sheet === 'block'}
          onClose={() => setSheet(null)}
          title={optionsText.blockTitle(name)}
          text={optionsText.blockText(name)}
          confirmLabel={optionsText.blockConfirm}
          loading={block.isPending}
          error={block.isError ? errorText(block.error, optionsText.error) : null}
          onConfirm={() => block.mutate(s.user.id, { onSuccess: () => (setSheet(null), router.replace('/(tabs)/pet')) })}
        />
          </>
      )}
      </SheetScreen>
  );
}
