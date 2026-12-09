/**
 * Le lendemain (V7-Lendemain) : « C’était comment ? » (Super, Sympa, Bof, ou « Je n’ai pas pu venir »), puis « Dire
 * bonjour » à qui on veut de la tablée : si c'est réciproque, vous êtes liés. Rien n'est dit à l'autre d'un bonjour
 * sans retour.
 */
import type { PlanFeeling } from '@blowy/domain';
import { Avatar, Banner, Button, DressedPet, FeelingPicker, Header, ListRow, ScreenTemplate, Skeleton, Stack, Text, Title, announce } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { useMe } from '@/features/me';
import { useAnswerAfter, usePlanAfter } from '@/features/plans';
import { plans as t } from '@/locales/plans';

export default function PlanAfterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const me = useMe().data;
  const after = usePlanAfter(id);
  const answer = useAnswerAfter(id);
  const a = after.data;
  const close = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/(tabs)/quartier');
  };
  const header = <Header backVariant="white" onBack={close} backGlyph="close" backLabel={t.lendemain.back} />;
  if (!a) {
    return (
      <ScreenTemplate header={header}>
        {after.isError ? <Banner tone="error" text={t.lendemain.error} actionLabel={t.quartier.retry} onAction={() => void after.refetch()} /> : <Skeleton height={320} radius="lg" />}
      </ScreenTemplate>
    );
  }
  const feel = (f: PlanFeeling) => answer.mutate({ feeling: f }, { onSuccess: () => announce(t.lendemain.done) });
  const absent = a.feeling === 'absent';
  return (
    <ScreenMotion>
      <ScreenTemplate header={header}>
        <Stack gap={16} align="center">
          {me ? <DressedPet species={me.pet.species} outfit={me.pet.outfit} size={150} animated /> : null}
          <Title text={t.lendemain.title} variant="h1" center />
          <Text variant="bodyBold" muted center>
            {a.plan.title}
          </Text>
        </Stack>
        <Stack gap={12} top={16}>
          {!a.open ? <Banner tone="info" text={t.lendemain.closed} /> : null}
          {a.open && !a.feeling ? (
            <>
              <FeelingPicker
                choices={[
                  { key: 'super' as const, label: t.lendemain.feelings.super, objet: 'medaille' },
                  { key: 'sympa' as const, label: t.lendemain.feelings.sympa, objet: 'coeur' },
                  { key: 'bof' as const, label: t.lendemain.feelings.bof, objet: 'bougie' },
                ]}
                selected={null}
                onSelect={feel}
                disabled={answer.isPending}
              />
              <Button label={t.lendemain.feelings.absent} variant="link" onPress={() => feel('absent')} />
            </>
          ) : null}
          {a.feeling ? <Text center variant="bodyBold">{absent ? t.lendemain.absentText : t.lendemain.done}</Text> : null}
          {a.open && a.feeling && !absent && a.people.length > 0 ? (
            <>
              <Text variant="bodyBold" size={18} accessibilityRole="header">
                {t.lendemain.peopleTitle}
              </Text>
              <Text muted>{t.lendemain.peopleText}</Text>
              {a.people.map((p) => (
                <ListRow
                  key={p.userId}
                  title={p.displayName}
                  left={<Avatar size={44} uri={p.avatarUrl} face="clear" pet={p.pet} name={p.displayName} />}
                  right={<Text variant="bodyBold">{p.linkId ? t.lendemain.write : p.helloSent ? t.lendemain.helloSent : t.lendemain.hello}</Text>}
                  disabled={(!p.linkId && p.helloSent) || answer.isPending}
                  accessibilityLabel={p.linkId ? t.lendemain.writeA11y(p.displayName) : p.helloSent ? `${p.displayName}, ${t.lendemain.helloSent}` : t.lendemain.helloA11y(p.displayName)}
                  // Bonjour réciproque : le lien existe, son chat s'ouvre.
                  onPress={() => (p.linkId ? router.push({ pathname: '/link/[id]', params: { id: p.linkId } }) : answer.mutate({ hellos: [p.userId] }))}
                />
              ))}
            </>
          ) : null}
          {answer.isError ? <Banner tone="error" text={errorText(answer.error, t.lendemain.error)} onClose={() => answer.reset()} /> : null}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
