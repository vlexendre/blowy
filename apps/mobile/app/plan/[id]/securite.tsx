/**
 * Sécurité d'un plan (V7-Securite, menu) : signaler le plan, bloquer quelqu'un de la tablée (floue ou non, par la clé
 * de sa place), prévenir un proche (le plan envoyé à quelqu'un de confiance), quitter le plan (ou l'annuler pour qui
 * le pose). Signaler en deux touches : « … » puis « Signaler ce plan ».
 */
import { Button, Glyph, ListRow, SheetTemplate, color } from '@blowy/ui';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Share } from 'react-native';

import { presentShare } from '@/core';
import { detailInfo, useCancelPlan, useLeavePlan, usePlan } from '@/features/plans';
import { plans as t } from '@/locales/plans';

export default function PlanSafetyMenu() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const plan = usePlan(id).data;
  const leave = useLeavePlan();
  const cancel = useCancelPlan();
  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/plan/[id]', params: { id } }));
  const go = (pathname: '/plan/[id]/signaler' | '/plan/[id]/bloquer') => router.replace({ pathname, params: { id } });
  const seated = plan?.my === 'pending' || plan?.my === 'confirmed';
  const others = (plan?.seats ?? []).filter((s) => !s.me).length;
  const tell = () => {
    if (!plan) return;
    void presentShare(() => Share.share({ message: t.confirme.tellMessage(plan.title, detailInfo(plan), plan.venue?.street ?? '') }));
  };
  const quit = () => {
    if (!plan) return;
    if (plan.my === 'host')
      Alert.alert(t.plan.cancelConfirm, t.plan.cancelText, [
        { text: t.plan.keep, style: 'cancel' },
        { text: t.plan.cancelYes, style: 'destructive', onPress: () => cancel.mutate(plan.id, { onSuccess: close }) },
      ]);
    else
      Alert.alert(t.plan.leaveConfirm, undefined, [
        { text: t.plan.keep, style: 'cancel' },
        { text: t.plan.leaveYes, style: 'destructive', onPress: () => leave.mutate(plan.id, { onSuccess: close }) },
      ]);
  };
  return (
    <SheetTemplate asScreen visible onClose={close} closeLabel={t.securite.dismiss} title={t.securite.menuA11y} footer={<Button label={t.securite.dismiss} variant="off" block onPress={close} />}>
      {plan?.my !== 'host' ? <ListRow title={t.securite.report} left={<Glyph name="shield" size={22} />} onPress={() => go('/plan/[id]/signaler')} /> : null}
      {others > 0 ? <ListRow title={t.securite.block} left={<Glyph name="close" size={22} />} onPress={() => go('/plan/[id]/bloquer')} /> : null}
      {seated || plan?.my === 'host' ? <ListRow title={t.securite.tell} left={<Glyph name="share" size={22} />} onPress={tell} /> : null}
      {seated || plan?.my === 'host' ? (
        <ListRow title={plan?.my === 'host' ? t.securite.cancelPlan : t.securite.leave} destructive left={<Glyph name="arrow" size={22} color={color.danger} />} onPress={quit} />
      ) : null}
    </SheetTemplate>
  );
}
