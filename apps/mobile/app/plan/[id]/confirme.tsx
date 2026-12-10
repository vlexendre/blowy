/**
 * Plan confirmé (V7-Confirme) : le flou tombe. Les visages nets, les prénoms, l'heure et le lieu (seulement maintenant),
 * « Ouvrir le chat du plan », « Calendrier » (l'interface du système, sans demander l'accès au calendrier) et « Prévenir un
 * proche » (le plan envoyé à quelqu'un de confiance). Joué une fois.
 */
import { Button, ConfirmedHero, Header, ScreenTemplate, Skeleton, Stack, announce } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Share } from 'react-native';

import { presentShare, ScreenMotion } from '@/core';
import { seatFaces, usePlan, whenLabel } from '@/features/plans';
import { addPlanToCalendar, calendarAvailable } from '@/features/plans/calendar';
import { plans as t } from '@/locales/plans';

export default function ConfirmedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const plan = usePlan(id).data;
  useEffect(() => {
    if (plan) announce(t.confirme.announce(plan.title));
  }, [plan]);
  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/plan/[id]', params: { id } }));
  const header = <Header backVariant="white" onBack={close} backGlyph="close" backLabel={t.confirme.close} />;
  if (!plan) {
    return (
      <ScreenTemplate header={header}>
        <Skeleton height={320} radius="lg" />
      </ScreenTemplate>
    );
  }
  const names = plan.seats.map((s) => s.displayName).filter((n): n is string => !!n);
  const when = whenLabel(plan, true);
  const venue = plan.venue ? t.confirme.venue(whenLabel(plan), plan.venue.name, plan.venue.street) : when;
  const tell = () =>
    void presentShare(() => Share.share({ message: t.confirme.tellMessage(plan.title, when, plan.venue ? `${plan.venue.name}${plan.venue.street ? `, ${plan.venue.street}` : ''}` : '') }));
  return (
    <ScreenMotion>
      <ScreenTemplate
        header={header}
        footer={
          <Stack gap={10}>
            <Button label={t.confirme.openChat} block onPress={() => router.replace({ pathname: '/plan/[id]/chat', params: { id: plan.id } })} />
            <Stack direction="row" gap={10}>
              {calendarAvailable ? <Button label={t.confirme.calendar} variant="off" onPress={() => void addPlanToCalendar(plan)} /> : null}
              <Button label={t.confirme.tellSomeone} icon="share" variant="off" block={!calendarAvailable} onPress={tell} />
            </Stack>
          </Stack>
        }
      >
        <ConfirmedHero
          title={t.confirme.title}
          planTitle={plan.title}
          seats={seatFaces(plan.seats, plan.seats.length)}
          seatsA11y={names.join(', ')}
          names={names.join(' · ')}
          venue={venue}
          line={t.confirme.line}
        />
      </ScreenTemplate>
    </ScreenMotion>
  );
}
