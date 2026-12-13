/**
 * Supprimer mon compte (W-D6) : le minimoa triste, « SUPPRIMER TON COMPTE ? », ce qui se passe en une phrase,
 * « Garder Nino » puis « Supprimer définitivement » (une confirmation du système : deux touchers depuis Mon compte,
 * App Review 5.1.1(v)). Le détail de ce qui est effacé et gardé s'ouvre en touchant la phrase (feuille), et la page
 * légale `supprimer-mon-compte` reste à un toucher. Le jeton de notifications part avant la suppression.
 */
import { Banner, CtaButton, DotNote, Figure, PromiseTemplate, SettingsSection, SheetTemplate } from '@blowy/ui';
import { router } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion, useApi } from '@/core';
import { useLinks } from '@/features/links';
import { openLegal, useDeleteAccount, useMe } from '@/features/me';
import { unregisterDevice } from '@/features/notifications';
import { confirmAction, goBack } from '@/features/session';
import { common } from '@/locales/common';
import { moi } from '@/locales/moi';

const t = moi.supprimer;

export default function Supprimer() {
  const api = useApi();
  const me = useMe();
  const links = useLinks();
  const remove = useDeleteAccount();
  const [detail, setDetail] = useState(false);
  const pet = me.data?.pet;
  const petName = pet?.name ?? common.speciesNames.nino;
  const back = () => goBack('/moi/compte');
  const confirm = () =>
    confirmAction({
      title: t.nuit.confirmTitle,
      message: t.nuit.confirmText,
      confirm: t.nuit.confirm,
      cancel: common.cancel,
      // Le jeton de notifications part d'abord (après, l'API ne connaît plus le compte).
      onConfirm: () => void unregisterDevice(api).finally(() => remove.mutate(undefined, { onSuccess: () => router.replace('/(onboarding)/welcome') })),
    });
  return (
    <ScreenMotion>
      <PromiseTemplate
        onBack={back}
        backLabel={common.back}
        heroTop={110}
        hero={<Figure species={pet?.species ?? 'nino'} outfit={pet?.outfit} pose="triste" crop="reaction" w={220} h={210} accessibilityLabel={petName} />}
        title={t.nuit.title}
        textTop={340}
        text={t.nuit.text(petName)}
        onTextPress={() => setDetail(true)}
        textHint={t.nuit.detailHint}
        actions={
          <>
            {remove.isError ? <Banner tone="error" text={t.error} actionLabel={common.retry} onAction={() => remove.mutate()} /> : null}
            <CtaButton label={t.cancel(petName)} onPress={back} />
            <CtaButton label={t.nuit.forever} tone="danger" height={52} onPress={confirm} loading={remove.isPending} />
          </>
        }
        // Le détail de ce qui est effacé et gardé, en lien visible (et en touchant la phrase).
        below={<CtaButton label={t.nuit.detailLink} tone="text" height={44} size={14} accessibilityHint={t.nuit.detailHint} onPress={() => setDetail(true)} />}
      />
      <SheetTemplate visible={detail} onClose={() => setDetail(false)} title={t.erasedTitle} closeLabel={common.close} scroll>
        <SettingsSection rows={t.items(links.data ? links.data.length : null).map((r) => ({ ...r, chevron: false }))} />
        <SettingsSection title={t.keptTitle} rows={[...t.kept.map((r) => ({ ...r, chevron: false })), { key: 'details', title: t.details, onPress: openLegal('supprimer-mon-compte'), chevron: true }]} />
        {me.data?.plus ? <DotNote text={t.plusNote} /> : null}
      </SheetTemplate>
    </ScreenMotion>
  );
}

