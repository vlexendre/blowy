/**
 * Photo prise sur le moment (V7-Verif) : la règle d'abord (« Floue pour tous. Nette pour ta tablée, et pour les membres
 * Minimoa+ une fois ta place confirmée. »), puis la caméra frontale dans un ovale (pas d'import depuis la photothèque), l'envoi, et « C’est dans la
 * boîte. ». Refus du contrôle (`selfie_retry`) : « Réessayer », la photo d'avant reste ; `content_refused` : la raison.
 * Ouvert à l'inscription (`?next=/…`), et quand un geste des plans demande la photo (`photo_required`) ou qu'un compte
 * existant n'en a pas encore (`Me.plans.photoVerifiedAt` nul).
 */
import { ApiError } from '@blowy/api-client';
import { announce, Avatar, Banner, Button, CameraOval, Header, ScreenTemplate, Stack, Text, Title, VerifCompare } from '@blowy/ui';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking } from 'react-native';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { useMe } from '@/features/me';
import { openLegal } from '@/features/me/links';
import { useSelfie } from '@/features/plans';
import { plans } from '@/locales/plans';

const t = plans.verif;

export default function Verif() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const router = useRouter();
  const me = useMe().data;
  const selfie = useSelfie();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView | null>(null);
  const [step, setStep] = useState<'intro' | 'camera' | 'done'>('intro');
  const [shot, setShot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pet = me?.pet;
  const back = () => (step === 'camera' ? setStep('intro') : router.canGoBack() ? router.back() : router.replace('/(tabs)/pet'));
  const finish = () => router.replace((next && next.startsWith('/') ? next : '/(tabs)/pet') as Href);
  const header = <Header backVariant="white" onBack={back} backLabel={t.back} />;

  const retryCode = selfie.error instanceof ApiError && selfie.error.code === 'selfie_retry';
  const refusedCode = selfie.error instanceof ApiError && selfie.error.code === 'content_refused';

  const open = async () => {
    selfie.reset();
    const p = permission?.granted ? permission : await requestPermission();
    if (p.granted) setStep('camera');
  };
  const take = async () => {
    if (!camera.current || busy) return;
    setBusy(true);
    try {
      const pic = await camera.current.takePictureAsync({ quality: 0.8, skipProcessing: false });
      if (!pic?.uri) return;
      setShot(pic.uri);
      selfie.mutate(pic.uri, {
        onSuccess: () => {
          setStep('done');
          announce(t.okTitle);
        },
        onError: () => {
          setStep('intro');
          setShot(null);
        },
      });
    } finally {
      setBusy(false);
    }
  };

  if (step === 'done') {
    return (
      <ScreenMotion>
        <ScreenTemplate
          header={header}
          footer={
            <Stack gap={4}>
              <Button label={t.continue} block onPress={finish} />
              <Button label={t.redo} variant="link" onPress={() => void open()} />
            </Stack>
          }
        >
          {/* État `ok` : la photo nette dans un disque, « C’est dans la boîte. » et la règle (jamais « c'est bien toi »). */}
          <Stack gap={16} align="center" top={24}>
            <Avatar uri={shot ?? me?.avatarUrl ?? null} name={me?.displayName} face="clear" size={120} />
            <Title text={t.okTitle} variant="h1" center />
            <Text size={16} muted center>
              {t.okLine}
            </Text>
          </Stack>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  if (step === 'camera') {
    return (
      <ScreenMotion>
        <ScreenTemplate header={header}>
          <Stack gap={20} align="center" top={8}>
            <Title text={t.look} variant="h1" center />
            <CameraOval onShutter={() => void take()} shutterLabel={t.shutter} busy={busy || selfie.isPending}>
              <CameraView ref={camera} facing="front" style={{ flex: 1 }} />
            </CameraOval>
            {selfie.isPending ? <Text muted>{t.sending}</Text> : null}
          </Stack>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const denied = permission && !permission.granted && !permission.canAskAgain;
  // État `refus` (selfie_retry) : la vraie raison, « Réessayer » en bouton blanc, « Demander de l’aide » ; la photo
  // d'avant reste. Aucun moyen de passer (ni « Plus tard », ni croix).
  if (retryCode && !denied) {
    return (
      <ScreenMotion>
        <ScreenTemplate
          header={header}
          footer={
            <Stack gap={4}>
              <Button label={t.retry} variant="white" icon="camera" block onPress={() => void open()} />
              <Button label={t.help} variant="link" onPress={openLegal('assistance')} />
            </Stack>
          }
        >
          <Stack gap={16} top={8}>
            <Title text={t.retryTitle} variant="h1" />
            <Text size={16}>{selfie.error instanceof ApiError && selfie.error.message ? selfie.error.message : t.retryLine}</Text>
            <Text size={15} muted>
              {t.rule}
            </Text>
          </Stack>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }
  return (
    <ScreenMotion>
      <ScreenTemplate
        header={header}
        footer={
          denied ? (
            <Button label={t.openSettings} block onPress={() => void Linking.openSettings()} />
          ) : (
            <Button label={t.take} icon="camera" block onPress={() => void open()} loading={selfie.isPending} />
          )
        }
      >
        <Stack gap={16}>
          <Title text={t.title} variant="h1" />
          <Text size={16} muted>
            {t.line}
          </Text>
          {pet ? <VerifCompare pet={pet} blurUri={me?.avatarUrl ?? null} photoUri={shot && !retryCode && !refusedCode ? shot : null} leftLabel={t.yours} rightLabel={t.before} accessibilityLabel={t.compareA11y} /> : null}
          {/* La règle, dite avant la prise de vue (centrée, sans pictogramme, comme la maquette). */}
          <Text size={15} muted center>
            {t.rule}
          </Text>
          {refusedCode ? <Banner tone="error" title={t.refused} text={errorText(selfie.error, t.error)} /> : selfie.isError ? <Banner tone="error" text={t.error} /> : null}
          {denied ? <Banner tone="info" text={t.cameraDenied} /> : null}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
