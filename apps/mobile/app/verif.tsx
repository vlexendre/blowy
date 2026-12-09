/**
 * Photo prise sur le moment (V7-Verif) : la règle d'abord (« Floue pour tous, sauf ta tablée confirmée et les membres
 * Minimoa+. »), puis la caméra frontale dans un ovale (pas d'import depuis la photothèque), l'envoi, et « C’est dans la
 * boîte. ». Refus du contrôle (`selfie_retry`) : « Réessayer », la photo d'avant reste ; `content_refused` : la raison.
 * Ouvert à l'inscription (`?next=/…`), et quand un geste des plans demande la photo (`photo_required`) ou qu'un compte
 * existant n'en a pas encore (`Me.plans.photoVerifiedAt` nul).
 */
import { ApiError } from '@blowy/api-client';
import { announce, Banner, Button, CameraOval, Header, NoticePanel, ScreenTemplate, Stack, Text, Title, TrustLine, VerifCompare } from '@blowy/ui';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking } from 'react-native';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { useMe } from '@/features/me';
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
        onError: () => setStep('intro'),
      });
    } finally {
      setBusy(false);
    }
  };

  if (step === 'done') {
    return (
      <ScreenMotion>
        <ScreenTemplate header={header} footer={<Button label={t.continue} block onPress={finish} />}>
          <NoticePanel pet={pet ? { species: pet.species, outfit: pet.outfit } : null} petSize={110} title={t.okTitle} text={t.okLine} />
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
  return (
    <ScreenMotion>
      <ScreenTemplate
        header={header}
        footer={
          denied ? (
            <Button label={t.openSettings} block onPress={() => void Linking.openSettings()} />
          ) : (
            <Button label={retryCode ? t.retry : t.take} icon="camera" block onPress={() => void open()} loading={selfie.isPending} />
          )
        }
      >
        <Stack gap={16}>
          <Title text={retryCode ? t.retryTitle : t.title} variant="h1" />
          <Text size={16} muted>
            {t.line}
          </Text>
          {pet ? <VerifCompare pet={pet} photoUri={shot && !retryCode && !refusedCode ? shot : null} leftLabel={t.yours} rightLabel={t.before} accessibilityLabel={t.compareA11y} /> : null}
          {/* La règle, dite avant la prise de vue. */}
          <TrustLine text={t.rule} glyph="eye" />
          {retryCode || refusedCode ? <Banner tone="error" title={refusedCode ? t.refused : undefined} text={errorText(selfie.error, t.error)} /> : selfie.isError ? <Banner tone="error" text={t.error} /> : null}
          {denied ? <Banner tone="info" text={t.cameraDenied} /> : null}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
