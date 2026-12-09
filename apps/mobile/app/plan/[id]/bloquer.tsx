/**
 * Bloquer quelqu'un d'une tablée (V7-Securite, bloquer) : par la clé de sa place, même floue (son identité n'est
 * jamais révélée). Tu quittes la table, sauf si c'est ton plan. Confirmation avant chaque blocage.
 */
import { Avatar, Banner, Header, ListRow, ScreenTemplate, Stack, Text, Title, announce } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { useBlockSeat, usePlan } from '@/features/plans';
import { plans as t } from '@/locales/plans';

export default function PlanBlock() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const plan = usePlan(id).data;
  const block = useBlockSeat(id);
  const [done, setDone] = useState<string[]>([]);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/plan/[id]', params: { id } }));
  const people = (plan?.seats ?? []).filter((s) => !s.me);
  const nameOf = (s: (typeof people)[number]) => (s.host && s.displayName ? t.securite.host(s.displayName) : (s.displayName ?? t.securite.someone));
  const ask = (key: string, name: string) =>
    Alert.alert(t.securite.blockConfirm(name), t.securite.blockConfirmText, [
      { text: t.plan.keep, style: 'cancel' },
      {
        text: t.securite.blockAction,
        style: 'destructive',
        onPress: () =>
          block.mutate(key, {
            onSuccess: () => {
              setDone((d) => [...d, key]);
              announce(t.securite.blockedToast);
            },
          }),
      },
    ]);
  return (
    <ScreenMotion>
      <ScreenTemplate header={<Header backVariant="white" onBack={back} backLabel={t.securite.back} />}>
        <Stack gap={12}>
          <Title text={t.securite.blockTitle} variant="h1" />
          <Text muted>{t.securite.blockText}</Text>
          {people.map((s) => {
            const blocked = done.includes(s.key);
            const name = nameOf(s);
            return (
              <ListRow
                key={s.key}
                title={name}
                left={<Avatar size={40} uri={s.avatarUrl} face={s.face} pet={s.pet} />}
                right={<Text variant="bodyBold">{blocked ? t.securite.blocked : t.securite.blockAction}</Text>}
                disabled={blocked || block.isPending}
                onPress={() => ask(s.key, name)}
              />
            );
          })}
          {done.length > 0 ? <Banner tone="info" text={t.securite.blockedToast} /> : null}
          {block.isError ? <Banner tone="error" text={errorText(block.error, t.securite.error)} onClose={() => block.reset()} /> : null}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
