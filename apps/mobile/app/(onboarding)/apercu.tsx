/**
 * Aperçu des plans de ce soir (V7-Apercu, D8), après la localisation et avant la connexion : sans compte,
 * `api.plans.preview` avec le point (jamais gardé). Nombre réel ; ni prénom, ni visage, ni lieu ; un titre neutre est
 * normal. Hors des cinq villes : « Minimoa n’est pas encore dans ta ville » ; 0 plan : état vide honnête ; limite ou
 * panne : une ligne, et l'on continue. Les lignes se lisent, ne se touchent pas (rien à ouvrir sans compte).
 */
import { ApiError } from '@blowy/api-client';
import { Banner, Card, MinimoaSays, OnboardingTemplate, PlanRow, Skeleton, Stack, Text, Title } from '@blowy/ui';
import { useQuery } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';

import { ScreenMotion, useApi } from '@/core';
import { progressAt, useDraft, useDraftGate } from '@/features/onboarding';
import { cardFaces, PLACE_OBJET, whenLabel } from '@/features/plans';
import { goBack } from '@/features/session';
import { plans } from '@/locales/plans';

const t = plans.apercu;

export default function Apercu() {
  const gate = useDraftGate();
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <ApercuStep />;
}

function ApercuStep() {
  const api = useApi();
  const point = useDraft((d) => d.location);
  const species = useDraft((d) => d.species);
  const petName = useDraft((d) => d.petName);
  const preview = useQuery({
    queryKey: ['plans', 'preview', point?.latitude, point?.longitude],
    queryFn: () => api.plans.preview(point ? { latitude: point.latitude, longitude: point.longitude } : {}),
    enabled: !!point,
    retry: false,
    staleTime: 60_000,
  });
  if (!point) return <Redirect href="/(onboarding)/connexion" />;
  const d = preview.data;
  // La ville ouverte (D8, France entière), sinon l'une des cinq (ancienne API).
  const openCity = d ? (d.openCity !== undefined ? d.openCity : d.city) : null;
  const where = d?.zone?.name ?? openCity?.name ?? '';
  const pet = { species, name: petName, mood: 'joie' as const };

  return (
    <ScreenMotion>
      <OnboardingTemplate
        {...progressAt('localisation')}
        onBack={() => goBack('/(onboarding)/localisation')}
        backLabel={t.back}
        primaryLabel={t.cta}
        onPrimary={() => router.push('/(onboarding)/connexion')}
      >
        {preview.isPending ? (
          <Stack gap={12}>
            <Skeleton height={48} width="80%" radius="md" />
            <Skeleton height={260} radius="lg" />
          </Stack>
        ) : !d ? (
          <Banner tone="info" text={preview.error instanceof ApiError && preview.error.code === 'rate_limited' ? t.slowDown : t.error} />
        ) : !openCity ? (
          <Stack gap={8}>
            <Title text={t.outsideTitle} variant="h2" />
            <Text size={16} muted>
              {t.outsideText}
            </Text>
          </Stack>
        ) : d.count === 0 ? (
          <Stack gap={8}>
            <Title text={t.emptyTitle} variant="h2" />
            <Text size={16} muted>
              {t.emptyText}
            </Text>
          </Stack>
        ) : (
          <Stack gap={12}>
            <Stack gap={4}>
              <Title text={t.title(where).toUpperCase()} variant="h2" />
              <Text variant="bodyBold" size={16} muted>
                {t.count(d.count)}
              </Text>
            </Stack>
            <Card padding="sm">
              {d.plans.map((p, i) => {
                const info = `${p.moment ? whenLabel({ moment: p.moment, startsAt: p.startsAt }) : p.localDay} · ${plans.kindA[p.kind]}`;
                return (
                  <PlanRow
                    key={`${p.startsAt}-${i}`}
                    title={p.title}
                    info={info}
                    objet={PLACE_OBJET[p.kind]}
                    seats={cardFaces({ id: `apercu-${i}`, seatsTaken: p.seatsTaken, capacity: p.capacity })}
                    seatsA11y={plans.seatsA11y(p.seatsTaken, p.capacity)}
                    divider={i < d.plans.length - 1}
                    accessibilityLabel={`${p.title}. ${info}. ${plans.seatsA11y(p.seatsTaken, p.capacity)}`}
                  />
                );
              })}
            </Card>
            <Text size={14} muted>
              {t.rule}
            </Text>
          </Stack>
        )}
        <MinimoaSays pet={pet} line={t.bubble} />
      </OnboardingTemplate>
    </ScreenMotion>
  );
}
