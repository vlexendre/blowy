/**
 * « Nino te présente … » (V7-Presente, passe « chaleur ») : la personne du jour de la séance commune. Les points
 * communs viennent de l'API (`CheminPerson.together`, sinon `explanation.common`), la différence de
 * `explanation.explore` ; jamais leurs réponses. Photo très floue faite par le serveur. « Dire bonjour » =
 * `POST /v1/encounters/wave` ; « Pas cette fois » referme. Données : le résultat de la séance du jour (gardé sur
 * l'appareil), sinon les présentations du jour (`GET /v1/encounters`).
 */
import type { ObjetName } from '@blowy/ui';
import { Button, ButtonRow, Header, PresentHero, ReasonRow, RichText, ScreenTemplate, Stack, Text, Title, announce } from '@blowy/ui';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { useEncounters, useWave } from '@/features/encounters';
import { usePet } from '@/features/pet';
import { useSeanceResults } from '@/features/seance';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { plans } from '@/locales/plans';
import { rencontres } from '@/locales/rencontres';

const t = plans.chaleur;
const OBJETS: readonly ObjetName[] = ['maison', 'verre', 'assiette'];
const TINTS = ['parc', 'bar', 'cinema'] as const;

export default function Presente() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const pet = usePet().data?.pet;
  const fromSeance = useSeanceResults((s) => Object.values(s.results).flatMap((r) => r.people ?? []).find((p) => p.suggestion.user.id === userId));
  const fromEncounters = useEncounters().data?.suggestions.find((s) => s.user.id === userId);
  const wave = useWave();
  const [sent, setSent] = useState(false);
  const back = () => goBack('/(tabs)/pet');
  const header = <Header backVariant="white" onBack={back} backLabel={common.back} />;
  const s = fromSeance?.suggestion ?? fromEncounters;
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
          <ButtonRow
            left={<Button label={t.notNow} variant="white" block={false} onPress={back} />}
            right={
              <Button
                label={waved ? t.helloSent : t.hello}
                block
                disabled={waved}
                loading={wave.isPending}
                onPress={() =>
                  wave.mutate(s.user.id, {
                    onSuccess: () => {
                      setSent(true);
                      announce(t.helloSent);
                    },
                  })
                }
              />
            }
          />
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
              <ReasonRow key={r} objet={OBJETS[i % OBJETS.length] ?? 'maison'} tint={TINTS[i % TINTS.length] ?? 'parc'} kicker={kickers[i] ?? null} text={r} />
            ))}
          </Stack>
          <RichText
            size={16}
            runs={[
              { text: t.differ, variant: 'bodyBold' },
              { text: ` ${s.explanation.explore.text}`, muted: true },
            ]}
          />
          {wave.isError ? <Text size={15} muted>{rencontres.actionError}</Text> : null}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
