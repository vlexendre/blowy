/**
 * Garde-robe (W-GardeRobe), au point près : le titre et la pastille du nombre d'objets à toi (étoile), le minimoa
 * habillé sur son halo, quatre catégories (Tête, Yeux, Cou, Dos : `wardrobeTab`), les cases (portée cerclée de jaune
 * avec « Porté », objets Minimoa+ en pointillés avec un petit cadenas), « Garder cette tenue ». Toucher un objet à toi
 * le met ou le retire (optimiste) ; un objet à gagner ou Minimoa+ ouvre sa fiche (comment le gagner, essayer, Minimoa+).
 */
import type { WardrobeItem } from '@blowy/contract';
import { itemLabel, statGoalLabel } from '@/locales/content';
import type { StatKey } from '@blowy/domain';
import { itemById } from '@blowy/domain';
import {
  Banner,
  CollectionBanner,
  CountChip,
  ItemDetail,
  SheetTemplate,
  Skeleton,
  titleText,
  TryOnBar,
  WardrobeTemplate,
  type WardrobeTile,
} from '@blowy/ui';
import { type Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { ScreenMotion } from '@/core';
import { errorText } from '@/features/links';
import { usePet, useSetOutfit, useUnlocks, useWardrobe, WARDROBE_TABS, type WardrobeTab, wardrobeTab, withItem } from '@/features/pet';
import { openPlus } from '@/features/plus';
import { goBack } from '@/features/session';
import { wardrobe as t } from '@/locales/pet';
import { formatDate, upperFirst } from '@/locales/runtime';
import { useMe } from '@/features/me';
import { etoiles } from '@/locales/etoiles';

/** Objets liés à des fonctions retirées de l'app (défis, habitudes) : visibles seulement s'ils sont déjà possédés. */
const RETIRED_STATS: readonly StatKey[] = ['challenges', 'habitsKept'];
const isRetired = (i: WardrobeItem) => {
  const unlock = itemById(i.id)?.unlock;
  return i.state !== 'owned' && unlock?.kind === 'stat' && RETIRED_STATS.includes(unlock.stat);
};

/** Où l'on avance vers chaque étape. */
const SHORTCUT: Partial<Record<StatKey, Href | null>> = {
  careDays: '/(tabs)/pet',
  links: '/(tabs)/rencontres',
  bestLevel: '/(tabs)/chats',
  bestStreak: '/(tabs)/chats',
  words: '/(tabs)/moi',
  ritualStreak: '/pet/serie',
  referrals: '/(tabs)/moi',
  founded: '/(tabs)/rencontres',
};

export default function WardrobeScreen() {
  const router = useRouter();
  const pet = usePet();
  const wardrobe = useWardrobe();
  const setOutfit = useSetOutfit();
  const seen = useUnlocks((s) => s.seen);
  // Les étiquettes « nouveau » restent le temps de la visite, puis on les considère vues.
  const [newIds] = useState(() => useUnlocks.getState().fresh);
  const [tab, setTab] = useState<WardrobeTab>('tete');
  const [open, setOpen] = useState<WardrobeItem | null>(null);
  // Essayage d'un objet premium (aperçu sur son minimoa, jamais enregistré) ; `?try=` : vu sur un autre minimoa.
  const params = useLocalSearchParams<{ try?: string; from?: string }>();
  const [tryOn, setTryOn] = useState<string | null>(() => (typeof params.try === 'string' && itemById(params.try)?.unlock.kind === 'premium' ? params.try : null));
  useEffect(() => () => seen(), [seen]);

  const back = () => goBack('/(tabs)/pet');
  const w = wardrobe.data;
  const p = pet.data?.pet;

  // Un objet essayé qu'on possède déjà (ou qui n'est plus proposé) : pas d'essayage.
  const trying = w && tryOn && w.items.some((i) => i.id === tryOn && i.state === 'premium') ? tryOn : null;
  const tryItem = trying ? itemById(trying) : undefined;
  const shown = w ? (tryItem ? { ...w.outfit, [tryItem.slot]: tryItem.id } : w.outfit) : {};
  const items = (w?.items ?? []).filter((i) => !isRetired(i));
  const owned = items.filter((i) => i.state === 'owned').length;
  const stars = useMe().data?.stars;

  const select = (item: WardrobeItem) => {
    if (!w) return;
    if (item.state !== 'owned') {
      setOpen(item);
      return;
    }
    setTryOn(null);
    setOutfit.mutate(withItem(w.outfit, item.slot, item.id));
  };
  const go = (href: Href) => {
    setOpen(null);
    router.navigate(href);
  };
  // Minimoa+ monte en feuille : on attend que la fiche de l'objet soit redescendue (iOS ne présente pas deux
  // modales à la fois).
  const toPlus = () => {
    const item = open?.id;
    setOpen(null);
    setTimeout(() => openPlus('premium_item', item ? { item } : {}), 320);
  };
  /** Essayer l'objet premium ouvert sur son minimoa : la fiche descend, il le porte (aperçu). */
  const tryIt = () => {
    const item = open;
    setOpen(null);
    if (!item) return;
    const k = wardrobeTab(item);
    if (k) setTab(k);
    setTryOn(item.id);
  };

  const name = open ? (itemLabel[open.id] ?? open.id) : '';
  const goal = open?.goal;
  const tiles: WardrobeTile[] = items
    .filter((i) => wardrobeTab(i) === tab)
    .map((i) => {
      const worn = w?.outfit[i.slot] === i.id;
      const label = upperFirst(itemLabel[i.id] ?? i.id);
      const sub = worn ? t.worn : i.state === 'owned' ? t.owned : i.state === 'premium' ? t.premium : i.goal ? (t.goalShort[i.goal.stat]?.(i.goal.need) ?? '') : '';
      return {
        id: i.id,
        name: label,
        sub,
        state: worn ? 'worn' : i.state,
        accessibilityLabel: `${label}, ${sub}${newIds.includes(i.id) ? `, ${t.new}` : ''}`,
        accessibilityHint: worn ? t.hints.worn : t.hints[i.state],
      };
    });
  const season = w?.collection;

  return (
    <ScreenMotion>
      {!w || !p ? (
        <WardrobeTemplate
          title={titleText(t.title)}
          species={p?.species ?? 'nino'}
          outfit={{}}
          petLabel=""
          tabs={WARDROBE_TABS.map((k) => ({ key: k, label: t.tabs[k] }))}
          activeTab={tab}
          onTab={(k) => setTab(k as WardrobeTab)}
          tiles={[]}
          onTile={() => undefined}
          below={
            wardrobe.isError || pet.isError ? (
              <Banner tone="error" title={t.loadError} text={(wardrobe.error ?? pet.error)?.message ?? ''} actionLabel={t.retry} onAction={() => void Promise.all([wardrobe.refetch(), pet.refetch()])} />
            ) : (
              <Skeleton height={246} radius="lg" />
            )
          }
          primaryLabel={t.keep}
          onPrimary={back}
        />
      ) : (
        <WardrobeTemplate
          title={titleText(t.title)}
          // Tes étoiles en tout (`Me.stars`) ; une API plus ancienne sans total : le nombre d'objets à toi, comme avant.
          chip={
            stars !== undefined ? (
              <CountChip icon="etoile" label={String(stars)} accessibilityLabel={etoiles.bilan.total(stars)} />
            ) : (
              <CountChip icon="etoile" label={String(owned)} accessibilityLabel={t.ownedA11y(owned)} />
            )
          }
          species={p.species}
          outfit={shown}
          petLabel={t.petA11y(p.name)}
          tabs={WARDROBE_TABS.map((k) => ({ key: k, label: t.tabs[k], badge: items.some((i) => wardrobeTab(i) === k && newIds.includes(i.id)) }))}
          activeTab={tab}
          onTab={(k) => setTab(k as WardrobeTab)}
          tiles={tiles}
          onTile={(id) => {
            const item = items.find((i) => i.id === id);
            if (item) select(item);
          }}
          primaryLabel={t.keep}
          onPrimary={tryItem ? () => openPlus(params.from === 'worn' && tryItem.id === params.try ? 'worn_by' : 'try_on', { item: tryItem.id }) : back}
          below={
            <>
              {tryItem ? (
                <TryOnBar
                  title={t.tryTitle(itemLabel[tryItem.id] ?? tryItem.id, p.name)}
                  text={t.tryText}
                  keepLabel={t.tryKeep}
                  onKeep={() => openPlus(params.from === 'worn' && tryItem.id === params.try ? 'worn_by' : 'try_on', { item: tryItem.id })}
                  removeLabel={t.tryRemove}
                  onRemove={() => setTryOn(null)}
                />
              ) : null}
              {setOutfit.isError ? <Banner tone="error" text={errorText(setOutfit.error, t.outfitError)} onClose={() => setOutfit.reset()} /> : null}
              {/* Collection saisonnière : sa vraie date de fin vient du serveur (docs/DESIR.md). */}
              {season ? (
                <CollectionBanner
                  kicker={t.collection.name[season.id]}
                  title={t.collection.title(formatDate(new Date(`${season.until}T12:00:00Z`), { day: 'numeric', month: 'long' }), season.daysLeft)}
                  text={season.kept ? t.collection.kept : t.collection.text}
                  items={season.items}
                  action={season.kept ? null : { label: t.collection.cta, onPress: () => openPlus('collection') }}
                />
              ) : null}
            </>
          }
        />
      )}
      <SheetTemplate
        visible={!!open}
        onClose={() => setOpen(null)}
        closeLabel={t.close}
        header={
          open && p ? (
            <ItemDetail
              id={open.id}
              title={t.itemTitle(name)}
              text={open.state === 'premium' ? t.premiumText : t.where[open.slot]}
              note={open.state === 'premium' ? t.premiumNote : undefined}
              goal={goal ? { text: statGoalLabel[goal.stat]?.(goal.need) ?? '', have: goal.have, need: goal.need, hint: t.goalHint[goal.stat]?.(goal.have) } : undefined}
              action={
                open.state === 'premium'
                  ? { label: t.premiumCta, onPress: toPlus }
                  : goal && SHORTCUT[goal.stat]
                    ? { label: t.shortcut[goal.stat] ?? '', onPress: () => go(SHORTCUT[goal.stat] as Href) }
                    : undefined
              }
              secondary={open.state === 'premium' ? { label: t.tryOn(p.name), onPress: tryIt } : undefined}
              closeLabel={t.close}
              onClose={() => setOpen(null)}
            />
          ) : undefined
        }
      />
    </ScreenMotion>
  );
}
