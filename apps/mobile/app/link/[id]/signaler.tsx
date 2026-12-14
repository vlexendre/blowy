import { reportReasonLabel } from '@/locales/content';
import type { ReportBody } from '@blowy/contract';
import { REPORT_CHOICES } from '@/features/safety';
import { kit } from '@blowy/tokens';
import { AnswerPill, Banner, BottomBar, CtaButton, ListTemplate, NoteField, Skeleton, Typo } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ScreenMotion } from '@/core';
import { errorText, useBackToLink, useLink } from '@/features/links';
import { useBlock, useReport } from '@/features/safety';
import { chat as chatText, link as linkText, options as t } from '@/locales/chats';

type Reason = ReportBody['reason'];


/**
 * Signaler la personne d'un lien (W-D5) : les motifs en pilules (le choisi cerclé), une précision facultative,
 * « Signaler et bloquer » ou « Bloquer seulement », et le rappel des numéros d'urgence.
 */
export default function ReportScreen() {
  // `messageId` : un message précis (appui long dans le chat) ; la modération ne voit que lui et son contexte immédiat.
  const { id, messageId } = useLocalSearchParams<{ id: string; messageId?: string }>();
  const router = useRouter();
  const link = useLink(id);
  const report = useReport();
  const block = useBlock();
  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState('');
  const [missing, setMissing] = useState(false);
  const l = link.data;

  const back = useBackToLink(id);
  const toChats = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/(tabs)/chats');
  };

  const send = (withReport: boolean) => {
    if (!l) return;
    if (!withReport) {
      block.mutate(l.other.id, { onSuccess: toChats });
      return;
    }
    if (!reason) {
      setMissing(true);
      return;
    }
    const trimmed = details.trim();
    report.mutate(
      { userId: l.other.id, linkId: l.id, messageId: messageId || undefined, reason, details: trimmed ? trimmed : undefined },
      { onSuccess: () => block.mutate(l.other.id, { onSuccess: toChats }) },
    );
  };
  const name = l?.other.displayName ?? '';
  const n = t.reportNuit;
  const error = report.isError ? errorText(report.error, t.error) : block.isError ? errorText(block.error, t.error) : null;
  return (
    <ScreenMotion>
      <ListTemplate
        title={n.title}
        onBack={back}
        backLabel={linkText.back}
        intro={l ? n.intro(name) : undefined}
        flowTop={190}
        gap={10}
        flowBottom={170}
        fixed={
          l ? (
            <BottomBar veil>
              <CtaButton label={n.reportAndBlock} onPress={() => send(true)} loading={report.isPending || (block.isPending && !!reason)} />
              <CtaButton label={n.blockOnly} tone="text" onPress={() => send(false)} disabled={block.isPending} />
              {/* En danger : le rappel des numéros d'urgence (hors maquette, gardé). */}
              <Typo size={13} color={kit.texte2} center>
                {t.reportEmergency}
              </Typo>
            </BottomBar>
          ) : undefined
        }
      >
        {!l ? (
          link.isPending ? (
            <Skeleton height={280} radius="lg" />
          ) : (
            <Banner tone="error" title={linkText.loadError} text={link.error?.message ?? ''} actionLabel={linkText.retry} onAction={() => void link.refetch()} />
          )
        ) : (
          <>
            {messageId ? (
              <Typo size={15} color={kit.texte2} style={{ marginHorizontal: 4 }}>
                {chatText.reportText}
              </Typo>
            ) : null}
            <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
              {REPORT_CHOICES.map((r) => (
                <AnswerPill
                  key={r}
                  compact
                  label={reportReasonLabel[r] ?? r}
                  selected={reason === r}
                  onPress={() => {
                    setReason(r);
                    setMissing(false);
                  }}
                />
              ))}
            </View>
            {/* Précision facultative (hors maquette, gardée pour la modération). */}
            <NoteField label={t.reportNote} value={details} onChangeText={setDetails} placeholder={t.reportNotePlaceholder} />
            {missing ? <Banner tone="error" text={t.reportPickFirst} /> : null}
            {error ? <Banner tone="error" text={error} /> : null}
          </>
        )}
      </ListTemplate>
    </ScreenMotion>
  );
}
