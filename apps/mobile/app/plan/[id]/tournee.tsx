/**
 * La tournée (V7-Tournee, qui pose seulement) : « Nino a parlé à 12 minimoas. 3 ont dit oui. » Des nombres réels
 * (`PlanDetail.tour`), les minimoas de qui a dit oui (la tablée), les autres en pointillé : on ne sait rien d'eux.
 */
import { Button, Header, ScreenTemplate, Skeleton, SpeechBubble, Stack, Text, Title, TourRing } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenMotion } from '@/core';
import { useMe } from '@/features/me';
import { usePlan } from '@/features/plans';
import { plans as t } from '@/locales/plans';

export default function TourScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const plan = usePlan(id).data;
  const pet = useMe().data?.pet;
  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/plan/[id]', params: { id } }));
  const header = <Header onBack={close} backLabel={t.tournee.close} />;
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
      <ScreenTemplate header={header} footer={<Button label={t.tournee.seePlan} block onPress={close} />}>
        <Stack gap={16} align="center">
          <Title text={shown > 0 ? t.tournee.title(pet.name, shown) : t.tournee.nobody(pet.name)} variant="h1" center />
          {shown > 0 ? (
            <Text variant="bodyBold" size={22} center>
              {t.tournee.joined(joined)}
            </Text>
          ) : null}
          <TourRing pet={pet} shown={shown} joined={guests} accessibilityLabel={t.tournee.ringA11y(shown, joined)} />
          <SpeechBubble text={joined > 0 ? t.tournee.line : t.tournee.waiting(pet.name)} tone="dark" tail="none" />
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
