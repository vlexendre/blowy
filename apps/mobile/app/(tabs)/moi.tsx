/**
 * Onglet Moi (W-B7) : ton minimoa en médaillon, « ALEX, 30 ANS » (l'âge vient de l'API, jamais la date), depuis quand
 * vous êtes ensemble, trois chiffres (liens, jours d'affilée, objets), les lignes à objet de verre : ta vision (et, derrière
 * elle, la question de Nino et ce qu'il sait de toi : `/moi/vision`), garde-robe, habitudes, Minimoa+, réglages.
 */
import { space } from '@blowy/tokens';
import { Banner, MeNightTemplate, Skeleton, TabTemplate } from '@blowy/ui';
import { router } from 'expo-router';
import { View } from 'react-native';

import { ScreenMotion } from '@/core';
import { useMe } from '@/features/me';
import { useHabits } from '@/features/habits';
import { openPlus } from '@/features/plus';
import { common } from '@/locales/common';
import { moi } from '@/locales/moi';
import { plans } from '@/locales/plans';
import { moiNuit as nuit } from '@/locales/moi-nuit';
import { useLinks } from '@/features/links';
import { useUnlocks, useWardrobe } from '@/features/pet';
import { useDailySeance } from '@/features/seance';
import { autour } from '@/locales/autour';
import { habitudes } from '@/locales/habitudes';

export default function Moi() {
  const me = useMe();
  const habits = useHabits();
  const links = useLinks();
  const seance = useDailySeance();
  const wardrobe = useWardrobe();
  const freshIds = useUnlocks((st) => st.fresh);

  if (!me.data) {
    return (
      <ScreenMotion>
        <TabTemplate gutter={16} gap={8} top={62}>
          {me.isError ? (
            <Banner tone="error" title={common.errorTitle} text={moi.tab.errorText} actionLabel={common.retry} onAction={() => void me.refetch()} />
          ) : (
            <View style={{ gap: space.md }} accessibilityLabel={common.loading}>
              <Skeleton height={56} radius="lg" />
              <Skeleton height={200} radius="lg" />
              <Skeleton height={112} radius="lg" />
            </View>
          )}
        </TabTemplate>
      </ScreenMotion>
    );
  }

  const m = me.data;
  const petName = m.pet.name;
  const h = habits.data;
  // Les chiffres de la tête (W-B7) : de vraies données seulement (liens vivants, série du jour, objets à toi).
  const linkCount = links.data?.length ?? 0;
  const streak = seance.data?.streak ? seance.data.streak.current : null;
  const owned = (wardrobe.data?.items ?? []).filter((i) => i.state === 'owned').length;
  const daysTogether = Math.max(1, Math.floor((Date.now() - new Date(m.pet.bornAt).getTime()) / 86_400_000) + 1);
  const fresh = (wardrobe.data?.items ?? []).filter((i) => i.state === 'owned' && freshIds.includes(i.id)).length;

  return (
    <ScreenMotion>
      <MeNightTemplate
        species={m.pet.species}
        outfit={m.pet.outfit}
        petLabel={petName}
        title={nuit.head(m.displayName, m.age)}
        subtitle={nuit.since(petName, daysTogether)}
        stats={[
          { value: String(linkCount), label: nuit.stats.links(linkCount) },
          { value: streak === null ? '–' : String(streak), label: nuit.stats.streak },
          { value: String(owned), label: nuit.stats.items(owned) },
        ]}
        rows={[
          { key: 'vision', icon: 'etoile', title: nuit.vision.title, subtitle: m.visionTestDone ? nuit.vision.done : nuit.vision.todo, onPress: () => router.push('/moi/vision') },
          {
            key: 'wardrobe',
            icon: 'couronne',
            title: nuit.wardrobe.title,
            subtitle: wardrobe.data ? (fresh > 0 ? nuit.wardrobeNew(owned, fresh) : nuit.wardrobe.sub(owned)) : undefined,
            onPress: () => router.push('/pet/garde-robe'),
          },
          // Hors maquette : la seule entrée des habitudes (W-B6), gardée pour ne rien cacher (règle 2.5.19).
          { key: 'habits', icon: 'flamme', title: habitudes.habits.row, subtitle: h ? habitudes.habits.rowSub(h.habits.length, h.limit) : undefined, onPress: () => router.push('/(tabs)/habitudes') },
          { key: 'plus', icon: 'cadenas', title: plans.moi.plus, subtitle: m.plus ? plans.moi.plusMember : autour.plusRow, onPress: () => openPlus('generic') },
          { key: 'settings', icon: 'maison', title: nuit.settings.title, subtitle: nuit.settings.sub, onPress: () => router.push('/moi/reglages') },
        ]}
      />
    </ScreenMotion>
  );
}
