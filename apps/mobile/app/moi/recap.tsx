/**
 * « Le mois du quartier » (V7-Recap) : des cartes 9:16 qu'on fait défiler, chiffres du quartier agrégés, jamais une
 * personne : la couverture, les plans posés (et la part où l'on mange), le titre du mois (s'il y en a un, relu par
 * l'équipe), toi (seulement si tu as vécu un plan ce mois-là). Pas de carte « mot le plus écrit » (aucune donnée, ADR).
 * `recap` nul (moins de 20 plans) : un état vide honnête, sans chiffre. « Partager » envoie la carte montrée.
 */
import { Button, EmptyState, Header, RecapCard, type RecapCardProps, RecapPager, ScreenTemplate, Skeleton, Stack, Text, Title, Banner } from '@blowy/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { config, ScreenMotion } from '@/core';
import { displayUrl, useMe, useStoryShare } from '@/features/me';
import { useRecap } from '@/features/plans';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { plans } from '@/locales/plans';

const t = plans.moi.recap;

export default function Recap() {
  const router = useRouter();
  const recap = useRecap();
  const me = useMe().data;
  const story = useStoryShare();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const header = <Header backVariant="white" onBack={() => goBack('/(tabs)/moi')} backLabel={common.back} title={t.title} />;
  const r = recap.data?.recap;

  if (!r) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={header}>
          {recap.isPending ? (
            <Skeleton height={420} radius="lg" />
          ) : recap.isError ? (
            <Banner tone="error" text={plans.moi.tastesError} actionLabel={common.retry} onAction={() => void recap.refetch()} />
          ) : (
            <EmptyState peek species={me?.pet.species ?? 'nino'} mood="neutre" title={t.emptyTitle} text={t.emptyText} actionLabel={t.emptyAction} onAction={() => router.navigate('/(tabs)/quartier')} />
          )}
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const url = displayUrl(config.webUrl);
  const cards: Omit<RecapCardProps, 'width'>[] = [
    { tone: 'coral' as const, title: t.cover(r.zone.name, r.monthLabel), lines: [t.coverLine], species: me?.pet.species ?? null },
    { tone: 'lavande' as const, title: t.posed(r.posed), lines: r.eatShare > 0 ? [t.eat(r.eatShare)] : [] },
    ...(r.titleOfMonth ? [{ tone: 'ink' as const, title: t.titleOfMonth, label: r.titleOfMonth }] : []),
    ...(r.me.plans > 0 ? [{ tone: 'rose' as const, title: t.me(r.me.plans, r.me.strangers), lines: [t.stayed(r.me.stayed), t.next] }] : []),
  ].map((c, i, all) => ({ ...c, footer: i === all.length - 1 ? url : null }));
  // La carte tient dans l'écran (9:16) : largeur bornée par la hauteur libre.
  const cardW = Math.min(width - 64, (height - 260) * (9 / 16));
  const shown = cards[Math.min(index, cards.length - 1)];

  return (
    <ScreenMotion>
      {shown ? <RecapCard ref={story.card} offscreen {...shown} /> : null}
      <ScreenTemplate
        header={header}
        footer={<Button label={t.share} variant="white" icon="share" block loading={story.busy} onPress={() => void story.share(t.shareMessage(r.zone.name, r.monthLabel), config.webUrl)} />}
      >
        <Stack gap={12}>
          <Title text={`${t.title.toUpperCase()} · ${r.monthLabel.toUpperCase()}`} variant="h2" />
          <RecapPager
            width={cardW}
            onIndex={setIndex}
            cards={cards.map((c, i) => ({
              ...c,
              key: String(i),
              accessibilityLabel: t.cardA11y(i + 1, cards.length, [c.title.replace(/\n/g, ' '), c.label, ...(c.lines ?? [])].filter(Boolean).join('. ')),
            }))}
          />
          <Text size={14} muted center>
            {`${Math.min(index, cards.length - 1) + 1} / ${cards.length}`}
          </Text>
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
