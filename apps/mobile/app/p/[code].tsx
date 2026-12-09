/**
 * Plan ouvert par son lien de partage (`minimoa://p/<code>`, `blowy://p/<code>`, `minimoa-dev://p/<code>`, puis
 * `https://minimoa.app/p/<code>`) : la page publique du plan (`api.plans.publicPlan`), ni visage, ni prénom, ni lieu ;
 * un titre neutre (« Un plan dans un bar ») est normal. L'API ne donne pas encore l'identifiant du plan à partir du
 * code (demande D10) : on mène au quartier plutôt qu'à la fiche.
 */
import { ApiError } from '@blowy/api-client';
import { Banner, Button, Header, PlanHeading, ScreenTemplate, Skeleton, Stack, Text } from '@blowy/ui';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenMotion, useApi } from '@/core';
import { whenLabel } from '@/features/plans';
import { goBack } from '@/features/session';
import { plans as t } from '@/locales/plans';

export default function SharedPlan() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const api = useApi();
  const plan = useQuery({ queryKey: ['plans', 'public', code], queryFn: () => api.plans.publicPlan(code ?? ''), enabled: !!code, retry: false });
  const p = plan.data;
  const header = <Header backVariant="white" onBack={() => goBack('/(tabs)/quartier')} backLabel={t.shared.back} />;
  const seePlans = <Button label={t.shared.seePlans} block onPress={() => router.replace('/(tabs)/quartier')} />;

  return (
    <ScreenMotion>
      <ScreenTemplate header={header} footer={plan.isPending ? null : seePlans}>
        {plan.isPending ? (
          <Stack gap={12}>
            <Skeleton height={80} radius="lg" />
            <Skeleton height={40} radius="md" />
          </Stack>
        ) : !p ? (
          <Banner tone="info" text={plan.error instanceof ApiError && plan.error.code === 'not_found' ? t.shared.notFound : t.shared.error} />
        ) : (
          <Stack gap={16} top={4}>
            <PlanHeading title={p.title} info={t.shared.info(p.moment ? whenLabel({ moment: p.moment, startsAt: p.startsAt }, true) : p.localDay, t.kindA[p.kind], p.zone.name)} badge={null} />
            <Text size={16} muted accessibilityLabel={t.seatsA11y(p.seatsTaken, p.capacity)}>
              {t.shared.seats(p.seatsTaken, p.capacity)}
            </Text>
            {!p.open ? <Text size={16}>{t.shared.passed}</Text> : null}
          </Stack>
        )}
      </ScreenTemplate>
    </ScreenMotion>
  );
}
