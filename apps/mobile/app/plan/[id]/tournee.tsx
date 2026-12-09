/**
 * La tournée (V7-Tournee, qui pose seulement) : « Nino a parlé à 12 minimoas. 3 ont dit oui. » Des nombres réels
 * (`PlanDetail.tour`), les minimoas de qui a dit oui (la tablée), les autres en pointillé : on ne sait rien d'eux.
 */
import { Button, Header, ScreenTemplate, Skeleton, SpeechBubble, Stack, Text, Title, TourRing } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Share } from 'react-native';

import { presentShare, ScreenMotion } from '@/core';
import { useMe } from '@/features/me';
import { usePlan } from '@/features/plans';
import { plans as t } from '@/locales/plans';

export default function TourScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const plan = usePlan(id).data;
  const pet = useMe().data?.pet;
  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/plan/[id]', params: { id } }));
  const header = <Header backVariant="white" onBack={close} backLabel={t.tournee.close} />;
  if (!plan || !pet || !plan.tour) {
    return (
      <ScreenTemplate header={header}>
        <Skeleton height={360} radius="lg" />
      </ScreenTemplate>
    );
  }
  const { shown, joined } = plan.tour;
  const guests = plan.seats.filter((s) => !s.host).map((s) => s.pet);
  return (
    <ScreenMotion>
      <ScreenTemplate
        header={header}
        footer={
          <Stack gap={4}>
            {/* Tant qu'il n'y a pas de oui, la tablée n'a rien à montrer : retour à la carte. */}
            {joined > 0 ? <Button label={t.tournee.seePlan} block onPress={close} /> : <Button label={t.tournee.backToMap} block onPress={() => router.replace('/(tabs)/quartier')} />}
            <Button label={t.tournee.share} variant="link" onPress={() => void presentShare(() => Share.share({ message: t.tournee.shareMessage(pet.name, shown, joined, plan.shareUrl) }))} />
          </Stack>
        }
      >
        <Stack gap={16} align="center">
          <Title text={shown > 0 ? t.tournee.title(pet.name, shown) : t.tournee.nobody(pet.name)} variant="h1" center />
          {shown > 0 ? (
            <Text variant="bodyBold" size={22} center>
              {joined > 0 ? t.tournee.joined(joined) : t.tournee.noYes}
            </Text>
          ) : null}
          <TourRing pet={pet} shown={shown} joined={guests} accessibilityLabel={t.tournee.ringA11y(shown, joined)} />
          <SpeechBubble text={joined > 0 ? t.tournee.line : shown > 0 ? t.tournee.lineWaiting : t.tournee.waiting(pet.name)} tone="dark" tail="none" />
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
