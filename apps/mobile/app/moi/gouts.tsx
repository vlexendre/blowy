/**
 * Moi › « Modifier » tes réponses (les cinq questions des plans, `api.plans.tastes`) : une question par bloc, deux
 * choix ; un toucher enregistre tout de suite (`answerTastes`), la réponse choisie porte la coche. Pas de bonne réponse.
 */
import { AnswerRow, Banner, SettingsTemplate, Skeleton, Stack, Text, announce } from '@blowy/ui';

import { ScreenMotion } from '@/core';
import { useAnswerTastes, useTastes } from '@/features/tastes';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { plans } from '@/locales/plans';

const t = plans.moi;

export default function Gouts() {
  const tastes = useTastes();
  const answer = useAnswerTastes();
  const back = () => goBack('/(tabs)/moi');
  const data = tastes.data;

  return (
    <ScreenMotion>
      <SettingsTemplate title={t.tastesTitle} intro={t.tastesLine} onBack={back} backLabel={common.back} gap={20}>
        {tastes.isPending ? (
          <Stack>
            <Skeleton height={140} radius="lg" />
            <Skeleton height={140} radius="lg" />
          </Stack>
        ) : tastes.isError ? (
          <Banner tone="error" text={t.tastesError} actionLabel={common.retry} onAction={() => void tastes.refetch()} />
        ) : (
          data?.questions.map((q) => (
            <Stack key={q.id} gap={8}>
              <Text variant="bodyBold" size={18} accessibilityRole="header">
                {q.text}
              </Text>
              {q.choices.map((c) => (
                <AnswerRow
                  key={c.id}
                  label={c.hint ? `${c.label} · ${c.hint}` : c.label}
                  selected={data.answers[q.id] === c.id}
                  onPress={() => {
                    if (answer.isPending || data.answers[q.id] === c.id) return;
                    answer.mutate({ answers: [{ questionId: q.id, choice: c.id }] }, { onSuccess: () => announce(t.tastesSaved) });
                  }}
                />
              ))}
            </Stack>
          ))
        )}
        {answer.isError ? <Banner tone="error" text={t.tastesError} onClose={() => answer.reset()} closeLabel={common.close} /> : null}
      </SettingsTemplate>
    </ScreenMotion>
  );
}
