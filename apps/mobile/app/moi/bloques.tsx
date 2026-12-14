/**
 * Personnes bloquées (W-D4) : une carte, une ligne par personne (le médaillon de son minimoa, « Bloqué le … » du
 * serveur, « Débloquer »), puis ce que fait un blocage. Personne : une ligne dans la carte.
 */
import { kit } from '@blowy/tokens';
import { Banner, ConversationMedallion, CtaButton, ItemRow, ListTemplate, NightCard, Skeleton, Typo } from '@blowy/ui';

import { ScreenMotion } from '@/core';
import { useMe } from '@/features/me';
import { useBlocks, useUnblock } from '@/features/safety';
import { errorMessage, goBack } from '@/features/session';
import { common } from '@/locales/common';
import { moi } from '@/locales/moi';
import { formatDate } from '@/locales/runtime';

const t = moi.bloques;

export default function Bloques() {
  const blocks = useBlocks();
  const unblock = useUnblock();
  const me = useMe();
  const list = blocks.data ?? [];
  return (
    <ScreenMotion>
      <ListTemplate title={t.title} onBack={() => goBack('/moi/reglages')} backLabel={common.back} flowTop={122} flowBottom={60}>
        {blocks.isError ? (
          <Banner tone="error" title={common.errorTitle} text={errorMessage(blocks.error)} actionLabel={common.retry} onAction={() => void blocks.refetch()} />
        ) : blocks.isLoading ? (
          <Skeleton height={140} radius="lg" />
        ) : (
          <NightCard gap={4}>
            {list.length ? (
              list.map((b) => (
                <ItemRow
                  key={b.userId}
                  left={<ConversationMedallion species={b.species} verre="main" size={48} />}
                  title={b.displayName}
                  subtitle={b.blockedAt ? t.nuit.on(formatDate(b.blockedAt, { day: 'numeric', month: 'long' })) : null}
                  right={
                    <CtaButton
                      label={t.unblock}
                      tone="smallOutline"
                      loading={unblock.isPending && unblock.variables === b.userId}
                      disabled={unblock.isPending}
                      accessibilityLabel={t.unblockLabel(b.displayName)}
                      onPress={() => unblock.mutate(b.userId)}
                      style={{ paddingHorizontal: 14 }}
                    />
                  }
                />
              ))
            ) : (
              <ItemRow title={t.empty} />
            )}
          </NightCard>
        )}
        {unblock.isError ? <Banner tone="error" text={errorMessage(unblock.error)} /> : null}
        <Typo size={13} leading={1.45} color={kit.texte2} style={{ marginHorizontal: 8 }}>
          {t.nuit.note(me.data?.pet.name ?? '')}
        </Typo>
      </ListTemplate>
    </ScreenMotion>
  );
}
