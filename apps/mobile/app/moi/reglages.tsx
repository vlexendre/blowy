/**
 * Réglages (W-D1) : trois cartes, Compte (Mon compte, Minimoa+), Ta présence (mode discret, lecture des chats par le
 * minimoa, personnes bloquées), Aide (Alertes, Confidentialité), et « Minimoa x.y · Zéro pub. Jamais. ». Derrière
 * « Confidentialité », en feuille : ce que le minimoa sait de toi, les minimoas dans tes chats, la position, ta photo,
 * qui tu es, les statistiques d'usage, l'assistance et les pages légales. Se déconnecter et supprimer : Mon compte.
 */
import { kit } from '@blowy/tokens';
import { At, Banner, CardLabel, ItemRow, ListTemplate, NightCard, NightSwitch, SettingsSection, SheetTemplate, Typo } from '@blowy/ui';
import Constants from 'expo-constants';
import { type Href, router } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { useMyMinimoas, useSetReadingDefault } from '@/features/links';
import { useDiscreet, useMapPhoto } from '@/features/map';
import { setAnalyticsConsent, useAnalyticsConsent } from '@/features/analytics';
import { openLegal, useMe } from '@/features/me';
import { openPlus } from '@/features/plus';
import { useBlocks } from '@/features/safety';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { meetmap } from '@/locales/meetmap';
import { moi } from '@/locales/moi';

const t = moi.reglages;

export default function Reglages() {
  const me = useMe();
  const blocks = useBlocks();
  const [helpSheet, setHelpSheet] = useState(false);
  /** Une page d'aide ou légale : la feuille se range d'abord. */
  const legal = (page: Parameters<typeof openLegal>[0]) => {
    const open = openLegal(page);
    return () => {
      setHelpSheet(false);
      open();
    };
  };
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const discreet = useDiscreet();
  const mapPhoto = useMapPhoto();
  const minimoas = useMyMinimoas();
  const setDefault = useSetReadingDefault();
  /** Une ligne de la feuille « Confidentialité » : la feuille se range d'abord. */
  const go = (href: Href) => () => {
    setHelpSheet(false);
    router.push(href);
  };
  const m = me.data;



  const analyticsOn = useAnalyticsConsent((x) => x.choice === 'granted');
  // Les sections arrivent en cascade (une fois) ; les lignes s'enfoncent au toucher, l'interrupteur file en ressort.
  const pet = m?.pet.name ?? '';
  const n = t.nuit;
  const readingOn = minimoas.readingDefault === 'on';
  return (
    <ScreenMotion>
      <ListTemplate
        title={t.title}
        onBack={() => goBack('/(tabs)/moi')}
        backLabel={common.back}
        fixed={
          <At bottom={40} left={0} right={0}>
            <Typo size={13} color={kit.texte2} center>
              {t.version(version)}
            </Typo>
          </At>
        }
      >
        <NightCard paddingHorizontal={14} gap={2}>
          <CardLabel>{t.sections.account}</CardLabel>
          <ItemRow title={t.rows.account.title} subtitle={n.accountSub} chevron onPress={() => router.push('/moi/compte')} />
          <ItemRow title={t.rows.plus.title} subtitle={t.rows.plus.subtitle(!!m?.plus)} chevron onPress={() => openPlus('generic')} />
        </NightCard>
        <NightCard paddingHorizontal={14} gap={2}>
          <CardLabel>{t.sections.privacy}</CardLabel>
          <ItemRow
            title={n.discreet.title}
            subtitle={n.discreet.subtitle}
            right={<NightSwitch value={!!m?.identity.discreet} onValueChange={(on) => discreet.mutate(on)} accessibilityLabel={n.discreet.title} disabled={!m || discreet.isPending} />}
          />
          <ItemRow
            title={meetmap.setting.label}
            subtitle={meetmap.setting.text}
            right={<NightSwitch value={!!m?.identity.mapPhoto} onValueChange={(on) => mapPhoto.mutate(on)} accessibilityLabel={meetmap.setting.label} disabled={!m || mapPhoto.isPending} />}
          />
          <ItemRow
            title={n.reading.title(pet)}
            subtitle={n.reading.subtitle}
            right={<NightSwitch value={readingOn} onValueChange={(on) => setDefault.mutate(on ? 'on' : 'off')} accessibilityLabel={n.reading.title(pet)} disabled={setDefault.isPending} />}
          />
          <ItemRow title={t.rows.blocked.title} subtitle={t.rows.blocked.subtitle(blocks.data ? blocks.data.length : null)} chevron onPress={() => router.push('/moi/bloques')} />
        </NightCard>
        <NightCard paddingHorizontal={14} gap={2}>
          <CardLabel>{n.help}</CardLabel>
          <ItemRow title={t.rows.notifications.title} subtitle={n.alertsSub} chevron onPress={() => router.push('/moi/notifications')} />
          {/* Derrière « Confidentialité » (hors maquette mais exigé) : position, statistiques, qui tu es, minimoas, pages légales. */}
          <ItemRow title={n.privacy.title} subtitle={n.privacy.subtitle(pet)} chevron onPress={() => setHelpSheet(true)} />
        </NightCard>
        {discreet.isError || setDefault.isError || mapPhoto.isError ? <Banner tone="error" text={common.genericError} onClose={() => (discreet.reset(), setDefault.reset(), mapPhoto.reset())} /> : null}
      </ListTemplate>
      <SheetTemplate visible={helpSheet} onClose={() => setHelpSheet(false)} title={t.nuit.privacy.title} closeLabel={common.close} scroll>
        <SettingsSection
          rows={[
            { key: 'known', title: t.nuit.known(m?.pet.name ?? ''), onPress: go('/moi/vision'), chevron: true },
            { key: 'minimoas', title: t.nuit.minimoas(m?.pet.name ?? ''), onPress: go('/moi/minimoas'), chevron: true },
            { key: 'location', title: t.rows.location.title, subtitle: t.rows.location.subtitle(!!m?.identity.location.consentAt), onPress: go('/moi/position'), chevron: true },
            { key: 'photo', title: moi.compte.photoLabel, onPress: () => (setHelpSheet(false), router.push({ pathname: '/moi/compte', params: { photo: '1' } })), chevron: true },
            { key: 'identity', title: t.nuit.identity, subtitle: m ? moi.identite.gender[m.identity.gender] : undefined, onPress: go('/moi/identite'), chevron: true },
            // Statistiques d'usage (Amplitude, États-Unis) : coupées tant que la personne n'a pas dit oui.
            { key: 'analytics', title: t.rows.analytics.title, subtitle: t.rows.analytics.subtitle(analyticsOn), switchValue: analyticsOn, onSwitchChange: (on: boolean) => setAnalyticsConsent(on) },
          ]}
        />
        <SettingsSection
          title={t.sections.help}
          rows={[
            { key: 'help', ...t.rows.help, onPress: legal('assistance'), chevron: true },
            { key: 'rules', ...t.rows.rules, onPress: legal('regles'), chevron: true },
            { key: 'safety', ...t.rows.safety, onPress: legal('securite'), chevron: true },
            { key: 'terms', ...t.rows.terms, onPress: legal('conditions'), chevron: true },
            { key: 'privacy', ...t.rows.privacy, onPress: legal('confidentialite'), chevron: true },
            { key: 'subscription', ...t.rows.subscription, onPress: legal('abonnement'), chevron: true },
            { key: 'legal', ...t.rows.legal, onPress: legal('mentions-legales'), chevron: true },
          ]}
        />
      </SheetTemplate>

    </ScreenMotion>
  );
}
