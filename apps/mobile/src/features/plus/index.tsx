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
import type { Paywall, PlanDto, Subscription } from '@blowy/contract';
import { FREE_MATCH_RADIUS_KM, MATCH_RADIUS_KM, OFFERS, PLUS_TRIGGERS, type PlusTrigger, type Species, monthlyEquivalentMinor } from '@blowy/domain';
import { type PlusPlanCard, PlusPlansTemplate, type PlusPlansPerk, SheetTemplate } from '@blowy/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking } from 'react-native';

import { keys, type SignedPurchase, useApi, usePorts, useSession } from '@/core';
import { openLegal } from '@/features/me/links';
import { common } from '@/locales/common';
import { naissance } from '@/locales/naissance';
import { plus as t } from '@/locales/plus';
import { formatPrice, hasCents } from '@/locales/runtime';
import { noteReviewPurchase } from '@/features/review';

import { PERK_VERRE, perkOrder, trialTimeline } from './paywall';

export { perkOrder, trialTimeline } from './paywall';

// ── Ouvrir la feuille depuis n'importe où ────────────────────────────────────

/**
 * Ce que la personne vient d'essayer de faire, ou le moment qui l'amène : le titre de la feuille et l'avantage mis en
 * tête en dépendent, et chaque ouverture est comptée par déclencheur (docs/DESIR.md). Liste du domaine.
 */
export const PLUS_REASONS = PLUS_TRIGGERS;
export type PlusReason = PlusTrigger;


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
  /**
   * Offre de fin d'inscription (W-A9) : « Ton bonjour est parti. », « N autres minimoas compatibles entre 10 et 20 km »,
   * « Continuer sans Minimoa+ » ; fermer, continuer ou acheter (après W-B9) mènent à `suite`.
   */
  onboarding?: { suite: string } | null;
}

/** Ordre des offres : 1 an, 1 mois, 1 semaine (celles que l'API sert, jamais une offre inventée). */
const PERIOD_ORDER = ['year', 'month', 'week'] as const;

export function PlusOffer({ pet, reason = 'generic', member = false, onClose, onContinue, onboarding }: PlusOfferProps) {
  const n = t.nuit;
  const { purchases } = usePorts();
  const paywall = usePaywall();
  const data: Paywall | undefined = paywall.data;
  const offers = data?.offers ?? [];
  const store = useStoreProducts(offers.map((o) => o.productId));
  const [plan, setPlan] = useState<PlanDto | null>(null);
  const [expanded, setExpanded] = useState(false);
  const buy = usePurchase(reason);
  usePlusOpened(reason, !member);
  const restore = useRestore();
  const [status, setStatus] = useState<{ tone: 'info' | 'success' | 'error'; text: string } | null>(null);
  const sub = data?.subscription;
  const isMember = member || !!sub?.plus;
  const byId = useMemo(() => new Map((store.data ?? []).map((p) => [p.productId, p])), [store.data]);

  // Là où l'on achète (iPhone, ou magasin simulé du mode local), seul le magasin donne prix et essai.
  const sellable = purchases.available;
  // Le magasin a répondu sans aucun de nos produits : même traitement qu'une panne, jamais un bouton d'achat sans prix.
  const storeEmpty = sellable && store.isSuccess && offers.length > 0 && !offers.some((o) => byId.has(o.productId));
  const storeDown = sellable && (store.isError || storeEmpty);
  const storeLoading = sellable && offers.length > 0 && store.isLoading;
  const unavailable = paywall.isError || storeDown;

  // Les formules : prix du magasin mis en forme par lui (`displayPrice`) ; hors iPhone, prix du domaine (`formatPrice`).
  const tiles: (PlusPlanCard<PlanDto> & { productId: string; trialDays: number; renewal: string })[] =
    storeLoading || storeDown
      ? []
      : [...offers]
          .sort((a, b) => PERIOD_ORDER.indexOf(a.period) - PERIOD_ORDER.indexOf(b.period))
          .flatMap((o) => {
            const s = byId.get(o.productId);
            if (sellable && (!s || s.price === null || !s.currency)) return [];
            const amountMinor = s && s.price !== null ? Math.round(s.price * 100) : OFFERS[o.plan].amountMinor;
            const currency = s?.currency ?? OFFERS[o.plan].currency;
            const amount = s?.displayPrice ?? formatPrice(amountMinor, currency, { keepCents: hasCents(amountMinor) });
            // L'essai n'est montré que si le magasin le propose à cette personne et que l'API l'offre encore.
            const trialDays = sellable && s && s.trialDays > 0 && (s.introEligible ?? false) && (data?.trial.eligible ?? false) ? s.trialDays : 0;
            const name = n.planName(n.tile[o.period]);
            const line = trialDays > 0 ? n.trialLine(trialDays) : n.paidToday;
            // « soit 5,00 € par mois » : l'annuelle seulement, subordonné au montant facturé.
            const perMonth = o.period === 'year' ? n.perMonth(formatPrice(monthlyEquivalentMinor({ ...OFFERS[o.plan], amountMinor }), currency, { keepCents: hasCents(amountMinor) })) : null;
            const renewal = n.renewal[o.period](amount);
            return [{ key: o.plan, productId: o.productId, trialDays, name, line, lineHighlight: trialDays > 0, amount, sub: perMonth, renewal, accessibilityLabel: [name, amount, perMonth, line].filter(Boolean).join(', ') }];
          });
  const chosenTile = tiles.find((x) => x.key === plan) ?? tiles.find((x) => x.key === data?.defaultPlan) ?? tiles[0];
  const visible = expanded ? tiles : chosenTile ? [chosenTile] : [];
  const retry = () => {
    setStatus(null);
    if (paywall.isError) void paywall.refetch();
    if (storeDown) void store.refetch();
  };
  const buyTile = () => {
    if (!chosenTile) return;
    setStatus(null);
    buy.mutate(chosenTile.productId, {
      onSuccess: (r) => {
        if (r.status === 'pending') setStatus({ tone: 'info', text: t.status.pending });
        // W-B9 : juste après l'achat ou le début de l'essai (jamais après une restauration).
        if (r.status === 'purchased') {
          if (r.subscription.plus) router.replace(onboarding ? { pathname: '/moi/plus-ouvert', params: { suite: onboarding.suite } } : '/moi/plus-ouvert');
          else setStatus({ tone: 'success', text: t.status.welcome(pet.name) });
        }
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
  const perks: PlusPlansPerk[] = perkOrder(reason).map((key) => ({ key, objet: PERK_VERRE[key], title: n.perks[key][0], text: n.perks[key][1] }));
  const farther = data?.teaser.fartherCompatible ?? 0;
  const headline =
    onboarding && farther > 0
      ? naissance.offer.headline(farther, FREE_MATCH_RADIUS_KM, MATCH_RADIUS_KM)
      : farther > 0
        ? n.headlineCount(farther, FREE_MATCH_RADIUS_KM, MATCH_RADIUS_KM)
        : n.headline;
  const trial = chosenTile && chosenTile.trialDays > 0 ? chosenTile.trialDays : 0;
  const timeline = chosenTile && trial > 0 ? trialTimeline(new Date(), trial, chosenTile.renewal, pet.name, data?.trial) : null;
  // App Store 3.1.2 : le montant facturé et sa période, l'essai et ce qui est prélevé ensuite, le renouvellement.
  const legalLine = chosenTile ? (trial > 0 ? `${n.freeThen(trial, chosenTile.renewal)}${n.renewalRest}` : `${chosenTile.renewal}${n.renewalRestToday}`) : null;

  return (
    // Tiroir du bas : il monte par-dessus l'écran d'où on vient, se tire vers le bas pour le fermer (jamais un fondu).
    <SheetTemplate asScreen bare visible onClose={onClose} closeLabel={common.close}>
      <PlusPlansTemplate
          onClose={onClose}
          closeLabel={common.close}
          title={n.lockA11y}
          headline={headline}
          perks={perks}
          timeline={isMember ? null : timeline}
          timelineLabel={n.timelineLabel}
          offers={isMember ? undefined : visible}
          selected={chosenTile?.key}
          onSelect={(k) => {
            setPlan(k);
            setStatus(null);
          }}
          offersLabel={t.offersLabel}
          moreLabel={!expanded && tiles.length > 1 ? n.more : undefined}
          onMore={() => setExpanded(true)}
          legalLine={legalLine}
          // Hors iPhone (rien à vendre ici) : pas de bouton désactivé, la ligne d'état le dit.
          ctaLabel={unavailable ? t.cta.retry : !sellable ? undefined : trial > 0 ? n.tryFor(trial) : t.plans.subscribe}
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
          restoreLabel={t.plans.restore}
          onRestore={purchases.available ? doRestore : undefined}
          restoreLoading={restore.isPending}
          kicker={onboarding ? naissance.offer.kicker : null}
          continueAction={onboarding ? { label: naissance.offer.continue, onPress: onContinue } : null}
          links={[
            { label: t.links.terms, onPress: openLegal('conditions') },
            { label: t.links.privacy, onPress: openLegal('confidentialite') },
          ]}
      />
    </SheetTemplate>
  );
}
