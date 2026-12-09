/**
 * Un souvenir de plan (V7-Souvenir, vue `app`) : la carte (date, titre, minimoas de la tablée, la phrase de l'API),
 * « Ce qu’il en reste : n liens. », « Partager » (carte 9:16 orange, ni prénom, ni visage, ni nom de lieu), puis
 * « Tes autres souvenirs ». Données : `api.plans.souvenirs` (aucune route par souvenir : on lit la liste). Aucun jaune.
 */
import { Banner, Button, Header, ScreenTemplate, SouvenirCard, SouvenirTiles, Stack, Text, Glyph, color } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { config, ScreenMotion } from '@/core';
import { displayUrl, useStoryShare } from '@/features/me';
import { PLACE_OBJET, useSouvenirs } from '@/features/plans';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { plans } from '@/locales/plans';
import { formatDate } from '@/locales/runtime';

const t = plans.moi;
const longDay = (day: string): string => {
  const s = formatDate(`${day}T12:00:00Z`, { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const shortDay = (day: string): string => {
  const s = formatDate(`${day}T12:00:00Z`, { weekday: 'short', day: 'numeric', month: 'short' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export default function Souvenir() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const souvenirs = useSouvenirs();
  const story = useStoryShare();
  const all = souvenirs.data?.items ?? [];
  const s = all.find((x) => x.planId === id);
  const others = all.filter((x) => x.planId !== id).slice(0, 2);
  const header = <Header backVariant="white" onBack={() => goBack('/(tabs)/moi')} backLabel={common.back} title={t.souvenirTitle.toUpperCase()} />;

  if (!s) {
    return (
      <ScreenMotion>
        <ScreenTemplate header={header}>
          {souvenirs.isError ? <Banner tone="error" text={plans.moi.tastesError} actionLabel={common.retry} onAction={() => void souvenirs.refetch()} /> : souvenirs.isSuccess ? <Text muted>{t.souvenirGone}</Text> : null}
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  return (
    <ScreenMotion>
      <SouvenirCard ref={story.card} offscreen story={{ url: displayUrl(config.webUrl) }} date={longDay(s.localDay)} title={s.title} pets={s.pets} line={s.line} />
      <ScreenTemplate header={header}>
        <Stack gap={16}>
          <SouvenirCard date={longDay(s.localDay)} title={s.title} pets={s.pets} line={s.line} accessibilityLabel={`${longDay(s.localDay)}. ${s.title}. ${s.line}`} />
          <Stack direction="row" gap={10} align="center">
            <Glyph name="link" size={20} color={color.mute} />
            <Text variant="bodyBold" size={16}>
              {t.remains(s.links)}
            </Text>
          </Stack>
          {/* « Partager » sous la carte (maquette), bouton blanc : pas de bouton principal sur cet écran. */}
          <Button label={t.share} variant="white" icon="share" block loading={story.busy} onPress={() => void story.share(t.shareMessage(s.title), config.webUrl)} />
          {others.length ? (
            <SouvenirTiles
              title={t.others}
              items={others.map((o) => ({
                key: o.planId,
                objet: PLACE_OBJET[o.kind],
                kind: plans.kind[o.kind],
                date: longDay(o.localDay),
                tint: o.kind,
                title: o.title,
                onPress: () => router.replace({ pathname: '/moi/souvenir/[id]', params: { id: o.planId } }),
                accessibilityLabel: t.souvenirA11y(plans.kind[o.kind], shortDay(o.localDay), o.title),
              }))}
            />
          ) : null}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
