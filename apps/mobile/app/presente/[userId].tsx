/**
 * « Nino te présente … » (V7-Presente, passe « chaleur ») : la personne du jour de la séance commune. Les points
 * communs viennent de l'API (`CheminPerson.together`, sinon `explanation.common`), la différence de
 * `explanation.explore` ; jamais leurs réponses. Photo très floue faite par le serveur. « Dire bonjour » =
 * `POST /v1/encounters/wave` ; « Pas cette fois » referme. Données : le résultat de la séance du jour (gardé sur
 * l'appareil), sinon les présentations du jour (`GET /v1/encounters`).
 */
import { Button, ButtonRow, Header, IconButton, PresentHero, ReasonRow, RichText, ScreenTemplate, SettingsSection, SheetTemplate, Stack, StatusLine, Text, Title, announce } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { ConfirmSheet, errorText, ReportSheet } from '@/features/links';
import { useBlock } from '@/features/safety';
import { options as optionsText } from '@/locales/chats';
import { useEncounters, useWave } from '@/features/encounters';
import { usePet } from '@/features/pet';
import { useDailySeance, useSeanceResults, useSetAside, useSkipPerson } from '@/features/seance';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { plans } from '@/locales/plans';
import { rencontres } from '@/locales/rencontres';

const t = plans.chaleur;

export default function Presente() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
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
      right={s ? <IconButton glyph="more" variant="white" label={t.moreOptions} onPress={() => setSheet('menu')} /> : undefined}
    />
  );
  const petName = pet?.name ?? '';

  if (!s) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={header} wash={pet?.species}>
          <Text muted>{t.gone}</Text>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }
  const name = s.user.displayName;
  const reasons = fromSeance?.together.points.length ? fromSeance.together.points : s.explanation.common.map((c) => c.text);
  const kickers = fromSeance?.together.points.length ? [] : s.explanation.common.map((c) => c.name);
  const waved = sent || s.waved;

  return (
    <ScreenMotion>
      <ScreenTemplate
        header={header}
        wash={pet?.species}
        footer={
          waved ? (
            // Envoyé : une ligne d'état, pas de bouton désactivé.
            <StatusLine label={t.helloSentLine} />
          ) : (
            <ButtonRow
              left={<Button
                  label={t.notNow}
                  variant="glass"
                  block={false}
                  onPress={() => {
                    // Masquée tout de suite ; envoyée à l'API (réessai si l'envoi échoue), puis la séance est relue.
                    const day = seanceDay ?? Object.entries(useSeanceResults.getState().results).find(([, r]) => r.people?.some((p) => p.suggestion.user.id === s.user.id))?.[0];
                    if (day) hide(day, s.user.id);
                    skip.mutate(s.user.id);
                    back();
                  }}
                />}
              right={
                <Button
                  label={t.hello}
                  block
                  loading={wave.isPending}
                  onPress={() =>
                    wave.mutate(s.user.id, {
                      onSuccess: () => {
                        setSent(true);
                        announce(t.helloSentLine);
                      },
                    })
                  }
                />
              }
            />
          )
        }
      >
        <Stack gap={16}>
          <Stack gap={6}>
            <Title text={t.presentHead(petName, name)} variant="h2" />
            {fromSeance?.line ? (
              <Text size={17} muted>
                {`« ${fromSeance.line} »`}
              </Text>
            ) : null}
          </Stack>
          <PresentHero person={s.user} mine={pet?.species ?? 'nino'} line={rencontres.via[s.via](s.mutualName)} />
          <Text variant="bodyBold" size={20} accessibilityRole="header">
            {t.why(petName)}
          </Text>
          <Stack gap={8}>
            {reasons.map((r, i) => (
              <ReasonRow key={r} tint="lilas" kicker={kickers[i] ?? null} text={r} />
            ))}
          </Stack>
          <RichText
            size={16}
            runs={[
              { text: t.differ, variant: 'bodyBold' },
              { text: ` ${s.explanation.explore.text}`, muted: true },
            ]}
          />
          {wave.isError ? <Text size={15} muted>{errorText(wave.error, rencontres.actionError)}</Text> : null}
          {reported ? <Text size={15}>{optionsText.reportDone}</Text> : null}
        </Stack>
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
      </ScreenTemplate>
    </ScreenMotion>
  );
}
