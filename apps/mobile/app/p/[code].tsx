/**
 * Plan ouvert par son lien de partage (`minimoa://p/<code>`, `blowy://p/<code>`, `minimoa-dev://p/<code>`, puis
 * `https://minimoa.app/p/<code>`) : `api.plans.byCode` donne l'identifiant, et la fiche s'ouvre à sa place ;
 * introuvable : « Ce plan n’existe plus. », sans explication. Sans session (ou autre panne) : la page publique du plan
 * (`api.plans.publicPlan`), ni visage, ni prénom, ni lieu ; un titre neutre (« Un plan dans un bar ») est normal.
 */
import { ApiError } from '@blowy/api-client';
import { Banner, Button, Header, PlanHeading, ScreenTemplate, Skeleton, Stack, Text } from '@blowy/ui';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { ScreenMotion, useApi } from '@/core';
import { whenLabel } from '@/features/plans';
import { goBack } from '@/features/session';
import { plans as t } from '@/locales/plans';

export default function SharedPlan() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const api = useApi();
  const byCode = useQuery({ queryKey: ['plans', 'byCode', code], queryFn: () => api.plans.byCode(code ?? ''), enabled: !!code, retry: false });
  const missing = byCode.error instanceof ApiError && byCode.error.code === 'not_found';
  const planId = byCode.data?.planId;
  useEffect(() => {
    if (planId) router.replace({ pathname: '/plan/[id]', params: { id: planId } });
  }, [planId, router]);
  const plan = useQuery({ queryKey: ['plans', 'public', code], queryFn: () => api.plans.publicPlan(code ?? ''), enabled: !!code && byCode.isError && !missing, retry: false });
  const p = plan.data;
  const header = <Header backVariant="white" onBack={() => goBack('/(tabs)/quartier')} backLabel={t.shared.back} />;
  const seePlans = <Button label={t.shared.seePlans} block onPress={() => router.replace('/(tabs)/quartier')} />;

  return (
    <ScreenMotion>
      <ScreenTemplate header={header} footer={byCode.isPending || planId ? null : seePlans}>
        {missing ? (
          <Text size={16}>{t.shared.notFound}</Text>
        ) : byCode.isPending || planId || plan.isPending ? (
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
