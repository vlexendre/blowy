/**
 * Minimoa+ : la feuille d'offre (« Moi › Minimoa+ », moments clés et tous les points d'entrée de l'app via
 * `openPlus(raison)`), les achats StoreKit vérifiés par l'API, la restauration et la synchronisation au lancement.
 *
 * Les faits viennent de l'API (`api.plus.paywall()` : offres, essai, avantages, nombre réel de personnes compatibles,
 * mentions). Là où l'on peut acheter, les prix et la durée de l'essai viennent du magasin seul (StoreKit, localisés) :
 * s'il ne répond pas, aucun prix ni bouton d'achat (jamais un prix inventé). Les prix de l'API ne servent qu'à présenter
 * l'offre là où rien n'est vendu (web, Android). Règles Apple suivies : `docs/AUDIT-APPLE.md` (« Minimoa+ et App Review »).
 */
import { ApiError } from '@blowy/api-client';
import type { Paywall, PaywallOffer, PlanDto, Subscription } from '@blowy/contract';
import { ITEMS, type ItemSlot, OFFERS, type Outfit, PLUS_PERKS, PLUS_TRIGGERS, type LeanPlusPerk, type PlansPlusPerk, type PlusPerk, collectionOfItem, monthlyEquivalentMinor, type PlusTrigger, type Species, yearlyDiscountPercent } from '@blowy/domain';
import { type IconName, type ObjetName, PlusPlansTemplate, type PlusOfferTile, type PlusPlansPerk, PlusTemplate, type PlusHeroPose, type PlusOfferView, type PlusPerkView, SheetTemplate } from '@blowy/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking } from 'react-native';

import { keys, type SignedPurchase, type StoreProduct, useApi, usePorts, useSession } from '@/core';
import { openLegal } from '@/features/me/links';
import { itemLabel } from '@/locales/content';
import { autour } from '@/locales/autour';
import { common } from '@/locales/common';
import { plus as t } from '@/locales/plus';
import { formatDate, formatPrice, hasCents } from '@/locales/runtime';
import { noteReviewPurchase } from '@/features/review';

// ── Ouvrir la feuille depuis n'importe où ────────────────────────────────────

/**
 * Ce que la personne vient d'essayer de faire, ou le moment qui l'amène : le titre de la feuille et l'avantage mis en
 * tête en dépendent, et chaque ouverture est comptée par déclencheur (docs/DESIR.md). Liste du domaine.
 */
export const PLUS_REASONS = PLUS_TRIGGERS;
export type PlusReason = PlusTrigger;

/** Avantages qui existent vraiment dans l'app (l'API et le domaine en listent encore d'autres : habitudes, bilan). */
const SHOWN_PERKS: readonly PlusPerk[] = ['more_encounters', 'map_everywhere', 'premium_items', 'streak_jokers', 'free_rename'];

const REASON_PERK: Partial<Record<PlusReason, PlusPerk>> = {
  premium_item: 'premium_items',
  map: 'map_everywhere',
  change_city: 'map_everywhere',
  rename: 'free_rename',
  jokers: 'streak_jokers',
  encounters: 'more_encounters',
  far_away: 'map_everywhere',
  try_on: 'premium_items',
  worn_by: 'premium_items',
  collection: 'premium_items',
};

/** Raisons dont le titre parle de l'objet touché (essayé, vu sur un autre minimoa). */
const ITEM_REASONS: readonly PlusReason[] = ['premium_item', 'try_on', 'worn_by'];

/**
 * Ouvre la feuille Minimoa+ par-dessus l'écran courant (modale transparente `moi/blowy-plus`). `item` : l'objet premium
 * touché (il flotte près du minimoa). La fermer revient à l'écran d'en dessous.
 */
export function openPlus(reason: PlusReason = 'generic', opts: { item?: string } = {}): void {
  router.push({ pathname: '/moi/blowy-plus', params: { reason, ...(opts.item ? { item: opts.item } : {}) } });
}

export const isPlusReason = (v: unknown): v is PlusReason => typeof v === 'string' && (PLUS_REASONS as readonly string[]).includes(v);

// ── Données ──────────────────────────────────────────────────────────────────

export const plusKeys = { paywall: ['plus', 'paywall'] as const, subscription: ['plus', 'subscription'] as const };

export function usePaywall() {
  const api = useApi();
  const session = useSession();
  return useQuery({ queryKey: plusKeys.paywall, queryFn: api.plus.paywall, enabled: !!session });
}

export function useSubscription(enabled = true) {
  const api = useApi();
  const session = useSession();
  return useQuery({ queryKey: plusKeys.subscription, queryFn: api.plus.subscription, enabled: enabled && !!session });
}

/** Prix localisés du magasin pour ces produits (erreur : le magasin n'a pas répondu ; rien n'est alors proposé). */
export function useStoreProducts(productIds: readonly string[]) {
  const { purchases } = usePorts();
  return useQuery({
    queryKey: ['plus', 'store', ...productIds],
    queryFn: () => purchases.products(productIds),
    enabled: purchases.available && productIds.length > 0,
    staleTime: 30 * 60_000,
    retry: 1,
  });
}

/**
 * Les avantages de Minimoa+, une seule source pour toute l'app : la liste et la phrase de l'API (`paywall.perks`, tirée de
 * `entitlements`), avec leur forme courte de l'app. Avant que l'API ait répondu : les clés du domaine (`PLUS_PERKS`).
 * La feuille, l'onglet Moi et les rencontres lisent tous ici (jamais une phrase d'avantage écrite ailleurs).
 */
export function usePlusPerks(petName: string): { key: PlusPerk; label: string | null; short: readonly string[] }[] {
  const paywall = usePaywall();
  const short = t.perks(petName) as Partial<Record<PlusPerk, readonly string[]>>;
  const fromApi = paywall.data?.perks;
  // Seuls les avantages qui existent dans l'app ; la phrase de l'API pour les gels dit encore « 3 jokers » : on la remplace.
  if (fromApi?.length)
    return fromApi
      .filter((p) => SHOWN_PERKS.includes(p.key) && short[p.key])
      .map((p) => ({ key: p.key, label: p.key === 'streak_jokers' ? null : p.label, short: short[p.key] ?? [p.label] }));
  return SHOWN_PERKS.map((key) => ({ key, label: null, short: short[key] ?? [] }));
}

/** Les avantages en une ligne (« Toute la carte · Changer de ville · … »), pour un bandeau. */
export function plusPerksLine(perks: ReturnType<typeof usePlusPerks>, max = 4): string {
  return perks.flatMap((p) => p.short).slice(0, max).join(' · ');
}

/** Envoie une transaction signée à l'API, puis la termine chez Apple (seulement si l'API l'a acceptée). */
async function submit(api: ReturnType<typeof useApi>, p: SignedPurchase, trigger?: PlusReason): Promise<Subscription> {
  const sub = await api.plus.submitPurchase({
    store: 'apple',
    signedTransaction: p.signedTransaction,
    ...(p.signedRenewalInfo ? { signedRenewalInfo: p.signedRenewalInfo } : {}),
    ...(trigger ? { trigger } : {}),
  });
  await p.finish();
  return sub;
}

function useRefreshPlus() {
  const qc = useQueryClient();
  return (sub?: Subscription) => {
    if (sub) qc.setQueryData(plusKeys.subscription, sub);
    void qc.invalidateQueries({ queryKey: keys.me });
    void qc.invalidateQueries({ queryKey: plusKeys.paywall });
    if (!sub) void qc.invalidateQueries({ queryKey: plusKeys.subscription });
  };
}

export type BuyResult = { status: 'purchased'; subscription: Subscription } | { status: 'pending' } | { status: 'cancelled' };

/** Achat : StoreKit (lié au compte par `appAccountToken`), vérification par l'API, puis `me` relu. */
export function usePurchase(trigger?: PlusReason) {
  const api = useApi();
  const { purchases } = usePorts();
  const qc = useQueryClient();
  const refresh = useRefreshPlus();
  return useMutation({
    mutationFn: async (productId: string): Promise<BuyResult> => {
      const me = qc.getQueryData<{ id: string }>(keys.me) ?? (await api.me.get());
      const out = await purchases.purchase(productId, me.id);
      if (out.status !== 'purchased') return out;
      try {
        return { status: 'purchased', subscription: await submit(api, out.purchase, trigger) };
      } catch (e) {
        // Payé chez Apple mais pas encore activé : la transaction reste ouverte, StoreKit la redonnera (et « restaurer »).
        throw new PlusActivationError(e);
      }
    },
    onSuccess: (r) => {
      // Pas de demande de note juste après un achat (features/review).
      if (r.status !== 'cancelled') noteReviewPurchase();
      if (r.status === 'purchased') refresh(r.subscription);
    },
  });
}

export class PlusActivationError extends Error {
  constructor(readonly cause: unknown) {
    super('activation');
  }
}

/** « Restaurer mes achats » : resynchronise avec le magasin et fait vérifier chaque abonnement en cours. */
export function useRestore() {
  const api = useApi();
  const { purchases } = usePorts();
  const refresh = useRefreshPlus();
  return useMutation({
    mutationFn: async (): Promise<Subscription | null> => {
      const list = await purchases.restore();
      let last: Subscription | null = null;
      for (const p of list) last = await submit(api, p);
      return last;
    },
    onSuccess: (sub) => refresh(sub ?? undefined),
  });
}

/**
 * Au lancement (connecté, inscrit) : chaque transaction qui arrive hors d'un achat (renouvellement, achat « en
 * attente » validé, achat fait ailleurs) est envoyée à l'API, puis `me` est relu. Rien sur le web ni en mode local.
 */
export function usePlusSync(enabled: boolean) {
  const api = useApi();
  const { purchases } = usePorts();
  const refresh = useRefreshPlus();
  useEffect(() => {
    if (!enabled || !purchases.available || purchases.simulated) return;
    return purchases.onUpdates((p) => {
      void submit(api, p)
        .then((sub) => refresh(sub))
        .catch(() => undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, purchases, api]);
}

// ── Mesure (docs/DESIR.md) ───────────────────────────────────────────────────

/** Compte l'ouverture de la feuille par déclencheur, une fois par ouverture (jamais bloquant, rien pour un membre). */
function usePlusOpened(reason: PlusReason, enabled: boolean) {
  const api = useApi();
  useEffect(() => {
    if (enabled) api.plus.opened(reason).catch(() => undefined);
    // Une fois par feuille.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

// ── La feuille ───────────────────────────────────────────────────────────────

/**
 * Prix d'une offre. Là où l'on achète : seulement ceux du magasin (montant facturé, équivalent mensuel calculé dessus) ;
 * produit absent : l'offre n'est pas proposée. Ailleurs (web, Android) : les prix de référence de l'API, pour information.
 */
function offerPrices(
  o: PaywallOffer,
  store: StoreProduct | undefined,
  sellable: boolean,
): { amount: string; price: string; perMonth: string | null; perMonthShort: string | null } | null {
  if (store) {
    const perMonth =
      o.period === 'year' && store.price !== null && store.currency ? formatPrice(Math.round((store.price * 100) / 12), store.currency, { keepCents: hasCents(Math.round(store.price * 100)) }) : null;
    return {
      amount: store.displayPrice,
      price: t.price[o.period](store.displayPrice),
      perMonth: perMonth ? t.perMonth(perMonth) : null,
      perMonthShort: perMonth ? t.perMonthShort(perMonth) : null,
    };
  }
  if (sellable) return null;
  return { amount: o.billed.display, price: o.labels.price, perMonth: o.labels.perMonth, perMonthShort: o.perMonth ? t.perMonthShort(o.perMonth.display) : null };
}

/**
 * Remise de l'annuel sur douze mensualités, calculée sur les prix du magasin (même devise) ; sinon aucune pastille.
 * Jamais contre l'hebdomadaire (52 semaines donneraient un chiffre plus flatteur, mais trompeur).
 */
function storeDiscount(yearly: StoreProduct | undefined, monthly: StoreProduct | undefined): number | null {
  if (!yearly?.price || !monthly?.price || !yearly.currency || yearly.currency !== monthly.currency) return null;
  // Même règle que l'API (domaine), appliquée aux montants du magasin.
  const pct = yearlyDiscountPercent({ ...OFFERS.yearly, amountMinor: Math.round(yearly.price * 100) }, { ...OFFERS.monthly, amountMinor: Math.round(monthly.price * 100) });
  return pct >= 5 ? pct : null;
}

/** Objets premium montrés autour du minimoa : celui qu'on vient de toucher d'abord. */
const PREMIUM = ITEMS.filter((i) => i.unlock.kind === 'premium' && !collectionOfItem(i.id)).map((i) => i.id);
function floatingFor(item: string | undefined): string[] {
  const rest = ['lunettes_pixel', 'aureole', ...PREMIUM].filter((id, i, all) => id !== item && all.indexOf(id) === i);
  return item && PREMIUM.includes(item) ? [item, rest[0] ?? 'aureole'] : rest.slice(0, 2);
}

const TEASER_SPECIES: readonly Species[] = ['suzie', 'gaston', 'pia'];

/** Ordre des lignes d'avantages (après celui de la raison). */
const PERK_ORDER = SHOWN_PERKS;
/** Icône 3D de chaque avantage. */
/** Objets réels des avantages des builds « Plans » (§9.16). */
/** Build « une idée » (décision du 13 déc. 2026) : un objet réel par avantage (`leanPerks`). */
const LEAN_PERK_OBJET: Record<LeanPlusPerk, ObjetName> = {
  people_around: 'lunettes',
  wider_radius: 'plan',
  more_presentations: 'etoile',
  change_city: 'cle-or',
  more_habits: 'calendrier',
  more_groups: 'ballons',
  premium_items: 'cintre',
};
const PLANS_PERK_OBJET: Record<PlansPlusPerk, ObjetName> = {
  plan_faces: 'lunettes',
  plans_daily: 'calendrier',
  other_cities: 'cle-or',
  people_of_day: 'etoile',
  premium_items: 'cintre',
};
const PERK_ICON: Partial<Record<PlusPerk, IconName>> = {
  more_encounters: 'coeurs',
  map_everywhere: 'balle',
  premium_items: 'cadeau',
  streak_jokers: 'flamme',
  free_rename: 'confettis',
};
/** Les trois avantages illustrés par une pose du minimoa, sous le titre (le dernier en tenue premium). */
const HERO: readonly { perk: PlusPerk; pose: PlusHeroPose['pose'] }[] = [
  { perk: 'more_encounters', pose: 'coucou' },
  { perk: 'map_everywhere', pose: 'marche' },
  { perk: 'premium_items', pose: 'fier' },
];

/**
 * Tenue de la vitrine : la collection saisonnière en cours (venue de l'API, avec sa vraie date de fin), sinon des objets
 * premium permanents (jamais l'objet d'une collection finie, qu'on ne peut plus avoir). L'objet touché prend sa place.
 */
const SHOWCASE: Outfit = { head: 'aureole', face: 'lunettes_pixel', body: 'chaine_or' };
function showcaseFor(item: string | undefined, collection: readonly string[] | null): Outfit {
  const base: Outfit = { ...SHOWCASE };
  if (collection?.length) {
    for (const slot of ['head', 'body', 'toy'] as const) {
      const pick = ITEMS.find((i) => i.slot === slot && collection.includes(i.id));
      if (pick) base[slot] = pick.id;
    }
    if (collection.some((id) => ITEMS.find((i) => i.id === id)?.slot === 'face')) delete base.face;
  }
  const touched = item ? ITEMS.find((i) => i.id === item && i.unlock.kind === 'premium') : undefined;
  return touched ? { ...base, [touched.slot as ItemSlot]: touched.id } : base;
}

/**
 * Déclencheurs du domaine sans titre propre ici (fonctions retirées, anciens moments clés, séance en plus : l'API les
 * garde pour les anciennes versions) : le titre général.
 */
const GENERIC_HEADLINE = ['habits_limit', 'detailed_review', 'moment_first_link', 'moment_streak_7', 'moment_second_day', 'chemin_more'] as const;
const isGenericHeadline = (r: PlusReason): r is (typeof GENERIC_HEADLINE)[number] => (GENERIC_HEADLINE as readonly string[]).includes(r);

function headlineFor(reason: PlusReason, petName: string, item?: string, collectionUntil?: string | null): string {
  const label = item ? itemLabel[item as keyof typeof itemLabel] : undefined;
  if (ITEM_REASONS.includes(reason)) {
    return label ? t.headline[reason as 'premium_item' | 'try_on' | 'worn_by'](label) : typeof t.headline.generic === 'function' ? t.headline.generic(petName) : t.headline.generic;
  }
  // La date de fin vient du serveur ; hors saison, le titre général.
  if (reason === 'collection') return collectionUntil ? t.headline.collection(collectionUntil) : t.headline.generic(petName);
  if (isGenericHeadline(reason)) return typeof t.headline.generic === 'function' ? t.headline.generic(petName) : t.headline.generic;
  const h = t.headline[reason];
  return typeof h === 'function' ? h(petName) : h;
}

export interface PlusOfferProps {
  pet: { name: string; species: Species; outfit?: Record<string, string> | null };
  reason?: PlusReason;
  /** Objet premium touché (raison `premium_item`). */
  item?: string;
  /** Membre ou non (`me.plus`). */
  member?: boolean;
  onClose: () => void;
  /** « Continuer gratuitement » (le paywall de l'inscription mène à l'app, ailleurs on revient en arrière). */
  onContinue: () => void;
}

export function PlusOffer({ pet, reason = 'generic', item, member = false, onClose, onContinue }: PlusOfferProps) {
  const { purchases } = usePorts();
  const paywall = usePaywall();
  const data: Paywall | undefined = paywall.data;
  const offers = data?.offers ?? [];
  const store = useStoreProducts(offers.map((o) => o.productId));
  const [plan, setPlan] = useState<PlanDto | null>(null);
  const buy = usePurchase(reason);
  usePlusOpened(reason, !member);
  const restore = useRestore();
  const [status, setStatus] = useState<{ tone: 'info' | 'success' | 'error'; text: string } | null>(null);
  const sub = data?.subscription;
  const isMember = member || !!sub?.plus;

  const byId = useMemo(() => new Map((store.data ?? []).map((p) => [p.productId, p])), [store.data]);
  const highlight = REASON_PERK[reason];
  // Une phrase « Titre : explication » par avantage (celle de l'API reste celle du lecteur d'écran), celui de la raison en tête.
  // Objets premium : les permanents, plus ceux de la collection en cours (jamais ceux d'une collection finie).
  const lines: Partial<Record<PlusPerk, readonly string[]>> = t.perkLines(pet.name, PREMIUM.length + (data?.collection?.items.length ?? 0));
  const perkKeys: PlusPerk[] = data?.perks.length ? data.perks.map((p) => p.key).filter((k) => SHOWN_PERKS.includes(k)) : [...SHOWN_PERKS];
  const perks: PlusPerkView[] = perkKeys
    .map((key) => {
      const [title = '', text = ''] = lines[key] ?? [];
      return { key, icon: PERK_ICON[key] ?? 'etoiles', title: t.colon(title), text, label: key === 'streak_jokers' ? undefined : data?.perks.find((p) => p.key === key)?.label, highlight: key === highlight };
    })
    .sort((a, b) => Number(!!b.highlight) - Number(!!a.highlight) || PERK_ORDER.indexOf(a.key as PlusPerk) - PERK_ORDER.indexOf(b.key as PlusPerk));
  // Builds « Plans » : les avantages d'aujourd'hui viennent de l'API (`plansPerks`), chacun avec son objet réel.
  const plansPerks: PlusPerkView[] | null = data?.plansPerks?.length
    ? data.plansPerks.map((p) =>
        // Les visages : le texte de l'app, jamais plus large que ce que fait le serveur (places confirmées seulement).
        p.key === 'plan_faces'
          ? { key: p.key, icon: 'etoiles' as const, objet: PLANS_PERK_OBJET[p.key], title: t.planFaces.title, text: t.planFaces.text, label: t.planFaces.title }
          : { key: p.key, icon: 'etoiles' as const, objet: PLANS_PERK_OBJET[p.key], title: p.label, text: '', label: p.label },
      )
    : null;
  const short = t.perks(pet.name) as Partial<Record<PlusPerk, readonly string[]>>;
  const poses: PlusHeroPose[] = HERO.map((h) => ({
    key: h.perk,
    pose: h.pose,
    label: short[h.perk]?.[0] ?? '',
    outfit: h.perk === 'premium_items' ? showcaseFor(item, data?.collection?.items ?? null) : (pet.outfit ?? null),
  }));

  // Là où l'on achète (iPhone, ou magasin simulé du mode local), seul le magasin donne prix et essai.
  const sellable = purchases.available;
  // Le magasin a répondu, mais sans aucun de nos produits (produits absents ou pas prêts dans App Store Connect, accord
  // « Paid Apps » non signé…) : même traitement qu'une panne, jamais un bouton d'achat sans prix.
  const storeEmpty = sellable && store.isSuccess && offers.length > 0 && !offers.some((o) => byId.has(o.productId));
  const storeDown = sellable && (store.isError || storeEmpty);
  const storeLoading = sellable && offers.length > 0 && store.isLoading;
  const yearlyStore = byId.get(offers.find((o) => o.period === 'year')?.productId ?? '');
  const monthlyStore = byId.get(offers.find((o) => o.period === 'month')?.productId ?? '');
  const discount = sellable ? storeDiscount(yearlyStore, monthlyStore) : null;
  const views: (PlusOfferView<PlanDto> & { trialDays: number })[] = (storeLoading || storeDown ? [] : offers).flatMap((o) => {
    const s = byId.get(o.productId);
    const prices = offerPrices(o, s, sellable);
    if (!prices) return [];
    const trialDays = sellable ? (s?.trialDays ?? 0) : o.trialDays;
    // L'essai n'est montré que si l'API le propose encore (aucun depuis le 21 nov. 2026), même si le magasin en annonce un.
    const eligible = trialDays > 0 && (data?.trial.eligible ?? false) && (s?.introEligible ?? true);
    const name = t.plan[o.plan];
    const badge = sellable ? (o.period === 'year' ? discount : null) : o.discountPercent;
    return [
      {
        key: o.plan,
        name: t.planCard[o.plan],
        amount: prices.amount,
        period: t.period[o.period],
        perMonth: prices.perMonthShort,
        badge: badge ? t.badge(badge) : null,
        price: prices.price,
        accessibilityLabel: [eligible ? t.lead.trial(name, trialDays) : name, prices.price, prices.perMonth, badge ? t.badge(badge) : null].filter(Boolean).join(', '),
        trialDays: eligible ? trialDays : 0,
        // Frise de l'essai (jour 0 · rappel · premier paiement) si elle correspond à l'essai de l'API (autre durée dans le
        // magasin : pas de frise) ; sans droit à l'essai, la frise dit le paiement, le renouvellement et l'annulation.
        timeline:
          eligible && data && trialDays === data.trial.days
            ? data.trial.timeline.map((step, i) => ({ title: t.colon(step.title), text: t.timeline[i] ?? step.text }))
            : eligible
              ? null
              : [
                  { title: t.colon(t.noTrial.today[0]), text: t.noTrial.today[1], glyph: 'unlock' as const },
                  { title: t.colon(t.noTrial.every[o.period]), text: t.noTrial.renews, glyph: 'star' as const },
                  { title: t.colon(t.noTrial.anytime[0]), text: t.noTrial.anytime[1], glyph: 'check' as const },
                ],
      },
    ];
  });
  // Le choix de la personne, sinon l'offre par défaut de l'API, sinon la première proposée.
  const chosen: PlanDto = [plan, data?.defaultPlan].find((k): k is PlanDto => !!k && views.some((v) => v.key === k)) ?? views[0]?.key ?? 'yearly';
  const current = views.length ? offers.find((o) => o.plan === chosen) : undefined;
  const currentView = views.find((v) => v.key === chosen);
  const trialDays = currentView?.trialDays ?? 0;
  // Fin de l'essai : la date du premier paiement, dite à côté du bouton.
  const firstPayment = trialDays > 0 ? formatDate(new Date(Date.now() + trialDays * 86_400_000), { day: 'numeric', month: 'long' }) : null;
  const unavailable = paywall.isError || storeDown;
  const retry = () => {
    setStatus(null);
    if (paywall.isError) void paywall.refetch();
    if (storeDown) void store.refetch();
  };

  const cta = unavailable ? t.cta.retry : !sellable ? t.cta.unavailable : trialDays > 0 ? t.cta.trial(trialDays) : t.cta.subscribe(currentView?.price ?? '');
  // Avec l'essai, le bouton dit aussi ce qui sera facturé ensuite, et à quelle période.
  const ctaSub = !unavailable && sellable && trialDays > 0 && currentView ? t.ctaThen(currentView.price) : null;

  const doBuy = () => {
    if (!current) return;
    setStatus(null);
    buy.mutate(current.productId, {
      onSuccess: (r) => {
        if (r.status === 'pending') setStatus({ tone: 'info', text: t.status.pending });
        if (r.status === 'purchased') setStatus({ tone: 'success', text: t.status.welcome(pet.name) });
      },
      onError: (e) => setStatus({ tone: 'error', text: e instanceof PlusActivationError ? t.status.activation : t.status.failed }),
    });
  };
  const doRestore = () => {
    setStatus(null);
    restore.mutate(undefined, {
      onSuccess: (s) => setStatus(s?.plus ? { tone: 'success', text: t.status.restored } : { tone: 'info', text: t.status.restoreNone }),
      onError: (e) => setStatus({ tone: 'error', text: e instanceof ApiError ? e.message : t.status.restoreError }),
    });
  };
  const manage = async () => {
    if (await purchases.manageSubscriptions()) return;
    void Linking.openURL(sub?.manageUrl ?? 'https://apps.apple.com/account/subscriptions');
  };

  // ── Builds « Plans » : feuille V7-Plus ─────────────────────────────────────
  // Deux offres (l'hebdomadaire n'est plus proposée aux nouveaux, ADR §13), prix du magasin ; hors iPhone (mode local),
  // prix du domaine (`OFFERS`). Équivalent mensuel et remise calculés par le domaine, au centime près (« soit 5,00 € »).
  // Build « une idée » : la même feuille, avec ses avantages (`leanPerks` : voir qui est autour, 20 km…).
  const leanList: PlusPlansPerk[] = (data?.leanPerks ?? []).map((p) => ({ key: p.key, objet: LEAN_PERK_OBJET[p.key], title: p.label }));
  const plansSheet = leanList.length > 0 || !!data?.plansPerks?.length;
  const anyTrial = sellable && offers.some((o) => {
    const s = byId.get(o.productId);
    return (s?.trialDays ?? 0) > 0 && (s?.introEligible ?? false) && (data?.trial.eligible ?? false);
  });
  const tiles: (PlusOfferTile<PlanDto> & { productId: string; renewal: string })[] =
    !plansSheet || storeLoading || storeDown
      ? []
      : offers
          .filter((o) => o.period === 'year' || o.period === 'month')
          .flatMap((o) => {
            const s = byId.get(o.productId);
            if (sellable && (!s || s.price === null || !s.currency)) return [];
            const amountMinor = s && s.price !== null ? Math.round(s.price * 100) : OFFERS[o.plan].amountMinor;
            const currency = s?.currency ?? OFFERS[o.plan].currency;
            const amount = s?.displayPrice ?? formatPrice(amountMinor, currency, { keepCents: hasCents(amountMinor) });
            const year = o.period === 'year';
            const line = year ? t.plans.perMonth(formatPrice(monthlyEquivalentMinor({ ...OFFERS.yearly, amountMinor }), currency, { keepCents: true })) : t.plans.billedMonthly;
            const pct = year ? (sellable ? discount : yearlyDiscountPercent()) : null;
            const badge = pct ? t.plans.badge(pct) : null;
            const name = year ? t.plans.yearly : t.plans.monthly;
            return [{ key: o.plan, productId: o.productId, name, amount, line, badge, renewal: year ? t.plans.renewal.year(amount) : t.plans.renewal.month(amount), accessibilityLabel: t.plans.offerA11y(name, amount, line, badge) }];
          });
  if (plansSheet && !anyTrial) {
    const chosenTile = tiles.find((x) => x.key === plan) ?? tiles.find((x) => x.key === data?.defaultPlan) ?? tiles[0];
    const buyTile = () => {
      if (!chosenTile) return;
      setStatus(null);
      buy.mutate(chosenTile.productId, {
        onSuccess: (r) => {
          if (r.status === 'pending') setStatus({ tone: 'info', text: t.status.pending });
          if (r.status === 'purchased') setStatus({ tone: 'success', text: t.status.welcome(pet.name) });
        },
        onError: (e) => setStatus({ tone: 'error', text: e instanceof PlusActivationError ? t.status.activation : t.status.failed }),
      });
    };
    const order: readonly PlansPlusPerk[] = ['plan_faces', 'plans_daily', 'other_cities'];
    const served = new Set(data?.plansPerks?.map((p) => p.key));
    const plansList: PlusPlansPerk[] = leanList.length
      ? leanList
      : order
          .filter((k) => served.has(k))
          .map((k) => {
            const [title, text] = t.plans.perks[k as keyof typeof t.plans.perks];
            return { key: k, objet: PLANS_PERK_OBJET[k], title, text };
          });
    return (
      <SheetTemplate asScreen bare visible onClose={onClose} closeLabel={common.close}>
        <PlusPlansTemplate
          onClose={onClose}
          closeLabel={common.close}
          title={t.plans.title}
          headline={leanList.length ? autour.plusHeadline : t.plansHeadline}
          species={pet.species}
          outfit={pet.outfit ?? null}
          perks={plansList}
          offers={isMember ? undefined : tiles}
          selected={chosenTile?.key}
          onSelect={(k) => {
            setPlan(k);
            setStatus(null);
          }}
          offersLabel={t.offersLabel}
          renewal={chosenTile ? { strong: chosenTile.renewal, rest: t.plans.renewalRest } : null}
          // Hors iPhone (rien à vendre ici) : pas de bouton désactivé, la ligne d'état le dit.
          ctaLabel={unavailable ? t.cta.retry : !sellable ? undefined : t.plans.subscribe}
          onCta={unavailable ? retry : sellable && chosenTile && !buy.isPending ? buyTile : undefined}
          ctaDisabled={unavailable ? paywall.isFetching || store.isFetching : !sellable || !chosenTile}
          ctaLoading={buy.isPending || paywall.isLoading || storeLoading}
          status={
            status ??
            (paywall.isError
              ? { tone: 'error', text: t.status.loadError }
              : storeDown
                ? { tone: 'error', text: storeEmpty ? t.status.noOffers : t.status.pricesError }
                : !sellable && data
                  ? { tone: 'info', text: t.status.unavailable }
                  : null)
          }
          devNote={purchases.simulated && !isMember ? t.status.simulated : null}
          member={
            isMember
              ? { title: t.member.title, summary: sub?.summary ?? t.member.fallback, manageLabel: sub?.store === 'apple' || purchases.available ? t.member.manage : undefined, onManage: () => void manage() }
              : null
          }
          freeNote={t.plans.free}
          restoreLabel={t.plans.restore}
          onRestore={purchases.available ? doRestore : undefined}
          restoreLoading={restore.isPending}
          links={[
            { label: t.links.terms, onPress: openLegal('conditions') },
            { label: t.links.privacy, onPress: openLegal('confidentialite') },
          ]}
        />
      </SheetTemplate>
    );
  }

  const teaserCount = data?.teaser.compatibleNearby ?? 0;
  return (
    <SheetTemplate asScreen bare visible onClose={onClose} closeLabel={common.close}>
      <PlusTemplate
        onClose={onClose}
        closeLabel={common.close}
        brand={t.brand}
        headline={plansPerks && (reason === 'generic' || reason === 'map' || reason === 'change_city' || isGenericHeadline(reason)) ? t.plansHeadline : headlineFor(reason, pet.name, item, data?.collection ? formatDate(new Date(`${data.collection.until}T12:00:00Z`), { day: 'numeric', month: 'long' }) : null)}
        pet={{ species: pet.species, name: pet.name }}
        poses={poses}
        floatingItems={floatingFor(item)}
        teaser={teaserCount > 0 && data?.teaser.label ? { label: data.teaser.label, species: TEASER_SPECIES } : null}
        perks={plansPerks ?? perks}
        heroPerks={HERO.map((h) => h.perk)}
        morePerksLabel={t.morePerks}
        offers={views}
        selected={chosen}
        onSelect={(k) => {
          setPlan(k);
          setStatus(null);
        }}
        offersLabel={t.offersLabel}
        ctaLabel={cta}
        ctaSubLabel={ctaSub}
        onCta={unavailable ? retry : sellable && current && !buy.isPending ? doBuy : undefined}
        ctaDisabled={unavailable ? paywall.isFetching || store.isFetching : !sellable || !current}
        ctaLoading={buy.isPending || paywall.isLoading || storeLoading}
        status={
          status ??
          (paywall.isError
            ? { tone: 'error', text: t.status.loadError }
            : storeDown
              ? { tone: 'error', text: storeEmpty ? t.status.noOffers : t.status.pricesError }
              : !sellable && data
                ? { tone: 'info', text: t.status.unavailable }
                : null)
        }
        devNote={purchases.simulated && data && !isMember ? t.status.simulated : null}
        member={
          isMember
            ? { title: t.member.title, summary: sub?.summary ?? t.member.fallback, manageLabel: sub?.store === 'apple' || purchases.available ? t.member.manage : undefined, onManage: () => void manage() }
            : null
        }
        continueLabel={isMember ? common.close : (data?.continueFreeLabel ?? t.continueFree)}
        onContinue={onContinue}
        restoreLabel={data?.restoreLabel ?? t.restore}
        onRestore={purchases.available ? doRestore : undefined}
        restoreLoading={restore.isPending}
        // Liens de l'app (pas de l'API) : là même si l'offre n'a pas chargé.
        links={[
          { label: t.links.terms, onPress: openLegal('conditions') },
          { label: t.links.privacy, onPress: openLegal('confidentialite') },
        ]}
        moreLinks={[{ label: t.links.plusTerms, onPress: openLegal('abonnement') }]}
        ctaNote={isMember || !currentView ? null : firstPayment ? t.ctaNote.trial(trialDays, currentView.price, firstPayment) : t.ctaNote.plain(currentView.price)}
      />
    </SheetTemplate>
  );
}
