/**
 * Signaler un plan (V7-Securite, motif) : un motif, la personne visée s'il s'agit de quelqu'un (par la clé de sa
 * place : son identité n'est jamais révélée), un mot facultatif. Puis « On regarde ça aujourd'hui. ».
 */
import type { ReportBody } from '@blowy/contract';
import { AnswerRow, Avatar, Banner, Button, Header, NoteField, Objet, ScreenTemplate, Stack, Text, Title } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { usePlan, useReportPlan } from '@/features/plans';
import { plans as t } from '@/locales/plans';

const REASONS = ['titre', 'lieu_non_public', 'harcelement', 'pas_la_photo', 'autre'] as const;
type Reason = (typeof REASONS)[number];
/** Ces motifs visent une personne de la tablée : on demande laquelle. */
const ABOUT_SOMEONE: readonly Reason[] = ['harcelement', 'pas_la_photo'];

export default function PlanReport() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const plan = usePlan(id).data;
  const report = useReportPlan();
  const [reason, setReason] = useState<Reason | null>(null);
  const [who, setWho] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [missing, setMissing] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/plan/[id]', params: { id } }));
  const toQuartier = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/(tabs)/quartier');
  };
  const people = (plan?.seats ?? []).filter((s) => !s.me);
  const needsWho = reason !== null && ABOUT_SOMEONE.includes(reason);

  if (report.isSuccess) {
    return (
      <ScreenMotion>
        <ScreenTemplate footer={<Button label={t.securite.backToQuartier} block onPress={toQuartier} />}>
          <Stack gap={8} top={24}>
            <Title text={t.securite.sentTitle} variant="h1" />
            <Text variant="bodyBold">{t.securite.sentText}</Text>
          </Stack>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const send = () => {
    if (!reason) return setMissing(t.securite.missing);
    if (needsWho && !who) return setMissing(t.securite.missingWho);
    setMissing(null);
    const body: ReportBody = { planId: id, reason, ...(needsWho && who ? { seatKey: who } : {}), ...(details.trim() ? { details: details.trim() } : {}) };
    report.mutate(body);
  };

  return (
    <ScreenMotion>
      <ScreenTemplate
        header={<Header backVariant="white" onBack={back} backLabel={t.securite.back} right={<Objet name="cadenas" size={44} />} />}
        footer={<Button label={t.securite.send} block loading={report.isPending} onPress={send} />}
      >
        <Stack gap={12}>
          <Title text={t.securite.motifTitle} variant="h1" />
          {REASONS.map((r) => (
            <AnswerRow key={r} label={t.securite.reasons[r]} selected={reason === r} onPress={() => setReason(r)} />
          ))}
          {needsWho ? (
            <Stack gap={8} top={8}>
              <Text variant="bodyBold" muted>
                {t.securite.who}
              </Text>
              {people.map((s) => (
                <AnswerRow
                  key={s.key}
                  label={s.host && s.displayName ? t.securite.host(s.displayName) : (s.displayName ?? t.securite.someone)}
                  icon={<Avatar size={36} uri={s.avatarUrl} face={s.face} pet={s.pet} />}
                  selected={who === s.key}
                  onPress={() => setWho(s.key)}
                />
              ))}
            </Stack>
          ) : null}
          <NoteField label={t.securite.details} value={details} onChangeText={setDetails} maxLength={1000} />
          {missing ? <Banner tone="info" text={missing} /> : null}
          {report.isError ? <Banner tone="error" text={errorText(report.error, t.securite.error)} onClose={() => report.reset()} /> : null}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
