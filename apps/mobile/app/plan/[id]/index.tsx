/**
 * Fiche d'un plan (V7-Plan) : le titre, une ligne d'info (le nom du lieu seulement une fois ta place confirmée), la
 * tablée (visages flous jusqu'à la confirmation, sauf Minimoa+ : §9.14), qui le pose, pourquoi le minimoa te le
 * montre, la phrase de confiance, et un seul bouton en bas : « J’en suis », « Tu es partant » (+ « Me retirer »),
 * « Ouvrir le chat du plan » une fois confirmé. Qui pose : « Ton plan », la tournée, « Annuler mon plan ».
 * La confirmation se joue une fois (V7-Confirme). Le menu « … » ouvre la sécurité.
 */
import { ApiError } from '@blowy/api-client';
import {
  announce,
  Banner,
  Button,
  Header,
  IconButton,
  MinimoaSays,
  PlanActionBar,
  PlanHeading,
  PlanShareCard,
  PlanStoryCard,
  ScreenTemplate,
  SeatFaces,
  Skeleton,
  Stack,
  Text,
  TrustLine,
} from '@blowy/ui';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Share } from 'react-native';

import { config, presentShare, ScreenMotion } from '@/core';
import { displayUrl, useStoryShare } from '@/features/me';
import { errorText } from '@/features/links';
import { useMe } from '@/features/me';
import { detailInfo, hostSeat, planFooter, seatFaces, useCancelPlan, useJoinPlan, useLeavePlan, usePlan, usePlanSeen } from '@/features/plans';
import { openPlus } from '@/features/plus';
import { plans as t } from '@/locales/plans';

export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const me = useMe();
  const query = usePlan(id);
  const join = useJoinPlan();
  const leave = useLeavePlan();
  const cancel = useCancelPlan();
  const seen = usePlanSeen();
  const [shareFailed, setShareFailed] = useState(false);
  const story = useStoryShare();
  const plan = query.data;
  const pet = me.data?.pet;
  const petName = pet?.name ?? '';

  // Ta place vient d'être confirmée : le flou tombe, une fois (V7-Confirme).
  // Seulement quand la fiche est à l'écran (pas sous le chat ouvert par un lien profond).
  const focused = useIsFocused();
  const confirmedNow = focused && plan && plan.my === 'confirmed' && plan.status === 'confirmed' && !seen.confirmed.includes(plan.id);
  useEffect(() => {
    if (!confirmedNow || !plan) return;
    seen.markConfirmed(plan.id);
    router.push({ pathname: '/plan/[id]/confirme', params: { id: plan.id } });
  }, [confirmedNow, plan, router, seen]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/quartier'));
  const header = (
    <Header
      onBack={back}
      backLabel={t.plan.back}
      backVariant="white"
      right={
        plan ? (
          <Stack direction="row" gap={10}>
            {plan.shareUrl ? (
              <IconButton
                glyph="share"
                variant="white"
                label={t.plan.share}
                onPress={() => void presentShare(() => Share.share(Platform.OS === 'ios' ? { url: plan.shareUrl ?? '' } : { message: plan.shareUrl ?? '' }), () => setShareFailed(true))}
              />
            ) : null}
            <IconButton glyph="more" variant="white" label={t.plan.more} onPress={() => router.push({ pathname: '/plan/[id]/securite', params: { id: plan.id } })} />
          </Stack>
        ) : null
      }
    />
  );

  if (!plan) {
    const gone = query.error instanceof ApiError && (query.error.code === 'not_found' || query.error.code === 'forbidden');
    return (
      <ScreenMotion>
        <ScreenTemplate header={header}>
          {query.isError ? (
            <Banner tone={gone ? 'info' : 'error'} text={gone ? t.plan.notFound : t.plan.error} actionLabel={gone ? undefined : t.quartier.retry} onAction={gone ? undefined : () => void query.refetch()} />
          ) : (
            <Stack gap={16} top={8}>
              <Skeleton height={72} radius="md" />
              <Skeleton height={24} width="60%" radius="md" />
              <Skeleton height={60} radius="lg" />
            </Stack>
          )}
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const footer = planFooter(plan);
  const host = hostSeat(plan.seats);
  const mine = plan.my === 'host';
  const confirmed = plan.status === 'confirmed' && (plan.my === 'confirmed' || mine);
  // « Voir les visages » (Minimoa+) seulement si l'abonnement en montrerait un : le serveur ne rend nettes que les places
  // confirmées, jamais celle de qui pose ; avant la confirmation du plan, toutes ses places attendent (rien à montrer).
  const plusWouldShow = plan.status === 'confirmed' && plan.seats.some((s) => s.face === 'blurred' && !s.host && !s.me);
  const busy = join.isPending || leave.isPending || cancel.isPending;
  const gestureError = join.error ?? leave.error ?? cancel.error;

  const askLeave = () =>
    Alert.alert(t.plan.leaveConfirm, undefined, [
      { text: t.plan.keep, style: 'cancel' },
      { text: t.plan.leaveYes, style: 'destructive', onPress: () => leave.mutate(plan.id, { onSuccess: () => announce(t.plan.leftA11y) }) },
    ]);
  const askCancel = () =>
    Alert.alert(t.plan.cancelConfirm, t.plan.cancelText, [
      { text: t.plan.keep, style: 'cancel' },
      { text: t.plan.cancelYes, style: 'destructive', onPress: () => cancel.mutate(plan.id) },
    ]);
  const openRoute = () => {
    const v = plan.venue;
    if (!v) return;
    const at = `${v.point.latitude},${v.point.longitude}`;
    const url = Platform.OS === 'ios' ? `http://maps.apple.com/?daddr=${at}&q=${encodeURIComponent(v.name)}` : `https://www.google.com/maps/dir/?api=1&destination=${at}`;
    void Linking.openURL(url);
  };
  const openChat = () => router.push({ pathname: '/plan/[id]/chat', params: { id: plan.id } });

  const bar =
    plan.plusRequired && footer.kind === 'join' ? (
      <PlanActionBar label={t.plan.withPlus} onPress={() => openPlus('change_city')} />
    ) : footer.kind === 'join' ? (
      <PlanActionBar
        label={t.plan.join}
        loading={join.isPending}
        onPress={() =>
          join.mutate(plan.id, {
            onSuccess: (p) => announce(t.plan.joinedA11y(p.title)),
            // Pas encore de photo prise sur le moment : V7-Verif, puis retour ici.
            onError: (e) => {
              if (e instanceof ApiError && e.code === 'photo_required') router.push({ pathname: '/verif', params: { next: `/plan/${plan.id}` } });
            },
          })
        }
      />
    ) : footer.kind === 'pending' ? (
      <PlanActionBar note={t.plan.waiting(petName)} linkLabel={t.plan.leave} onLink={askLeave} label={t.plan.joined} done disabled={busy} />
    ) : footer.kind === 'host' ? (
      <PlanActionBar note={plan.minTable ? t.plan.hostConfirmAt(plan.minTable) : t.plan.hostWaiting(petName)} linkLabel={t.plan.cancel} onLink={askCancel} label={t.plan.joined} done disabled={busy} />
    ) : footer.kind === 'chat' ? (
      <PlanActionBar label={t.plan.openChat} onPress={openChat} />
    ) : footer.kind === 'full' ? (
      <PlanActionBar note={t.plan.fullText} label={t.plan.full} done plain />
    ) : (
      // Plan terminé ou annulé : la phrase seule (le retour est déjà en haut) ; une tablée qui a une histoire la propose.
      <PlanActionBar
        note={plan.status === 'cancelled' || plan.status === 'removed' || plan.status === 'expired' ? t.plan.cancelled : t.plan.over}
        label={confirmed && plan.story.length > 0 && pet ? t.plan.shareStory : ''}
        onPress={confirmed && plan.story.length > 0 && pet ? () => void story.share(t.plan.shareStoryMessage(pet.name), config.webUrl) : undefined}
      />
    );

  return (
    <ScreenMotion>
      {/* Carte partagée (V7-Histoire) : ni visage, ni prénom, ni lieu, ni heure. L'histoire y est dans sa version sans
          prénom (`storyShared`, D6) ; absente : le titre et la phrase seuls. */}
      {confirmed && pet ? (
        <PlanShareCard
          ref={story.card}
          offscreen
          pet={pet}
          planTitle={plan.title}
          pets={plan.seats.map((s) => s.pet)}
          headline={t.plan.shareHeadline(pet.name)}
          kicker={plan.storyShared?.length ? t.plan.shareKicker : undefined}
          lines={plan.storyShared ?? []}
          url={displayUrl(config.webUrl)}
        />
      ) : null}
      <ScreenTemplate header={header} footer={bar}>
        <Stack gap={20} top={4}>
          <PlanHeading title={plan.title} info={detailInfo(plan)} badge={mine ? t.plan.yours : null} />
          <SeatFaces
            seats={seatFaces(plan.seats, plan.capacity, confirmed)}
            size={56}
            layout={confirmed ? 'row' : 'pile'}
            accessibilityLabel={t.seatsA11y(plan.seatsTaken, plan.capacity)}
          />
          {plusWouldShow && !me.data?.plus ? <Button label={t.plan.seeFaces} icon="eye" variant="accentLink" onPress={() => openPlus('map')} /> : null}
          {!confirmed ? <Text muted>{mine ? t.plan.postedByYou : host?.displayName ? t.plan.postedBy(host.displayName) : ''}</Text> : null}
          {plan.tour && mine ? <Button label={t.plan.tour(petName, plan.tour.shown)} variant="link" iconRight="chevron" onPress={() => router.push({ pathname: '/plan/[id]/tournee', params: { id: plan.id } })} /> : null}
          {plan.why && pet && !confirmed ? <MinimoaSays pet={pet} kicker={t.plan.why(petName)} line={plan.why} /> : null}
          {confirmed && plan.story.length > 0 && pet ? (
            <PlanStoryCard pet={pet} title={t.plan.story} lines={plan.story} shareLabel={t.plan.shareStory} onShare={() => void story.share(t.plan.shareStoryMessage(pet.name), config.webUrl)} />
          ) : null}
          {confirmed && plan.venue ? <Button label={t.plan.route} icon="route" variant="off" onPress={openRoute} block /> : null}
          {confirmed && plan.venue?.attribution ? (
            <Text size={13} muted>
              {plan.venue.attribution}
            </Text>
          ) : null}
          {gestureError ? <Banner tone="error" text={errorText(gestureError, t.plan.error, t.plan.errors)} onClose={() => (join.reset(), leave.reset(), cancel.reset())} /> : null}
          {shareFailed ? <Banner tone="error" text={t.plan.error} onClose={() => setShareFailed(false)} /> : null}
          <TrustLine text={t.plan.trust} />
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
