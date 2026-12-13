/**
 * Build « une idée » (décision du 13 déc. 2026 : le minimoa te présente des gens ; plus de plans), côté API :
 * - présentations dans un rayon de 10 km sans Minimoa+, 20 km avec (`entitlements().matchRadiusKm`), pour toutes les
 *   builds (seul le nombre change, pas la forme) ;
 * - carte « Autour de toi » d'une build « une idée » sans Minimoa+ : aucun repère, des silhouettes et un nombre dans les
 *   10 km (`around`), puis au-delà jusqu'à 20 km (`beyond`) ; avec Minimoa+, les repères ; une ancienne build garde sa
 *   carte de zone ;
 * - la feuille de Minimoa+ d'une build « une idée » lit `leanPerks`, sans avantage des plans ;
 * - les notifications des groupes reviennent vers une build « une idée » (pas la preuve d'habitude en photo).
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MemoryPusher } from '../src/integrations/push/memory-pusher';
import { NOTIFIER, type Notifier } from '../src/integrations/push/notifier';
import { PUSHER } from '../src/integrations/push/pusher';
import { memoryJws } from '../src/modules/billing/infrastructure/memory-billing';
import { PARIS, type TestWorld, onboardBody, startWorld } from './helpers';

const LEAN_BUILD = 90;
const OLD_BUILD = 80;
const DAY = 86_400_000;
/** ~5 km de PARIS. */
const AT_5_KM = { latitude: 48.83, longitude: 2.4 };
/** ~15 km au nord de PARIS. */
const AT_15_KM = { latitude: 49.0024, longitude: 2.3636 };

describe('build « une idée »', () => {
  let w: TestWorld;
  beforeEach(async () => {
    w = await startWorld({ APP_IOS_LEAN_BUILD: String(LEAN_BUILD), APP_IOS_ADA_BUILD: String(OLD_BUILD - 10), APP_IOS_PLANS_BUILD: String(OLD_BUILD - 5) });
  });
  afterEach(() => w.close());

  const app = (id: string, build: number | null): ApiClient =>
    createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, ...(build === null ? {} : { getClientInfo: () => ({ platform: 'ios' as const, build }) }) });
  const person = async (name: string, location: { latitude: number; longitude: number }, build: number | null = LEAN_BUILD) => {
    const id = randomUUID();
    const api = app(id, build);
    await api.me.onboard(onboardBody({ displayName: name, location }));
    return { id, api };
  };
  const yearly = (id: string) => {
    const now = w.clock.now().getTime();
    return memoryJws({
      transactionId: `T-${id}`,
      originalTransactionId: `O-${id}`,
      bundleId: 'app.blowy',
      productId: 'app.blowy.plus.yearly',
      purchaseDate: now,
      expiresDate: now + 30 * DAY,
      signedDate: now,
      environment: 'Sandbox',
      type: 'Auto-Renewable Subscription',
      appAccountToken: id,
    });
  };

  it('présentations : 10 km sans Minimoa+, 20 km avec', async () => {
    const ana = await person('Ana', PARIS);
    const near = await person('Près', AT_5_KM);
    const far = await person('Loin', AT_15_KM);
    w.clock.advanceDays(1);
    const free = (await ana.api.encounters.list()).suggestions.map((s) => s.user.id);
    expect(free).toContain(near.id);
    expect(free).not.toContain(far.id);
    // Une ancienne build voit la même règle (seul le nombre change).
    const old = (await app(ana.id, OLD_BUILD).encounters.list()).suggestions.map((s) => s.user.id);
    expect(old).not.toContain(far.id);

    await ana.api.plus.submitPurchase({ store: 'apple', signedTransaction: yearly(ana.id) });
    const plus = (await ana.api.encounters.list()).suggestions.map((s) => s.user.id);
    expect(plus).toEqual(expect.arrayContaining([near.id, far.id]));
  });

  it('carte sans Minimoa+ : silhouettes et nombres, aucun repère ; avec Minimoa+ : les repères', async () => {
    const ana = await person('Ana', PARIS);
    const near = await person('Près', AT_5_KM);
    const far = await person('Loin', AT_15_KM);
    w.clock.advanceDays(1);

    const map = await ana.api.vision.map();
    expect(map).toMatchObject({ status: 'ok', scope: 'zone', radiusKm: 10, pins: [], canChangeCity: false });
    expect(map.around).toMatchObject({ count: 1 });
    expect(map.around?.label).toMatch(/1 minimoa compatible ici/);
    expect(map.beyond.count).toBe(1);
    // Aucune identité, aucune position exacte : seulement des mailles de ~2 km.
    const json = JSON.stringify(map);
    for (const id of [near.id, far.id]) expect(json).not.toContain(id);
    expect(json).not.toMatch(/Près|Loin/);
    expect(map.around?.blurred.some((p) => p.latitude === AT_5_KM.latitude && p.longitude === AT_5_KM.longitude)).toBe(false);

    // Ancienne build : sa carte de zone, sans `around`.
    const old = await app(ana.id, OLD_BUILD).vision.map();
    expect(old.radiusKm).toBe(1.5);
    expect(old.around).toBeUndefined();

    await ana.api.plus.submitPurchase({ store: 'apple', signedTransaction: yearly(ana.id) });
    const plus = await ana.api.vision.map();
    expect(plus.scope).toBe('everywhere');
    expect(plus.around).toBeUndefined();
    expect(plus.pins.map((p) => p.user.id)).toEqual(expect.arrayContaining([near.id, far.id]));
  });

  it('feuille de Minimoa+ : `leanPerks`, sans avantage des plans', async () => {
    const ana = await person('Ana', PARIS);
    const lean = await ana.api.plus.paywall();
    expect(lean.perks).toEqual([]);
    expect(lean.plansPerks).toBeUndefined();
    expect(lean.leanPerks?.map((p) => p.key)).toEqual(['people_around', 'wider_radius', 'more_presentations', 'change_city', 'more_habits', 'more_groups', 'premium_items']);
    expect(lean.leanPerks?.[1]?.label).toMatch(/20 ?km/);
    const plans = await app(ana.id, OLD_BUILD).plus.paywall();
    expect(plans.leanPerks).toBeUndefined();
    expect(plans.plansPerks?.length).toBeGreaterThan(0);
  });

  it('réglages des notifications : plus d’interrupteur des plans pour une build « une idée »', async () => {
    const ana = await person('Ana', PARIS);
    const lean = await ana.api.notifications.settings();
    expect(lean.plansLabel).toBeUndefined();
    expect(lean.planChatLabel).toBeUndefined();
    const plans = await app(ana.id, OLD_BUILD).notifications.settings();
    expect(plans.plansLabel).toBeDefined();
  });

  describe('notifications', () => {
    let pusher: MemoryPusher;
    let notifier: Notifier;
    beforeEach(() => {
      pusher = w.app.get<MemoryPusher>(PUSHER);
      notifier = w.app.get<Notifier>(NOTIFIER);
      w.clock.advanceHours(8);
    });
    const withDevice = async (name: string, build: number) => {
      const c = await person(name, PARIS, build);
      const token = `ExponentPushToken[${name}-${c.id.slice(0, 6)}]`;
      await c.api.notifications.registerDevice({ token, platform: 'ios', timeZone: 'Europe/Paris' });
      await c.api.chemin.map();
      return { ...c, token };
    };
    const kindsSentTo = (token: string) => pusher.outbox.filter((m) => m.to === token).map((m) => m.data.kind);

    it('groupes de retour ; preuve en photo, ligue et bilans restent retirés', async () => {
      const lea = await withDevice('Lea', LEAN_BUILD);
      await notifier.notify(lea.id, 'group_message', { name: 'Tom', groupId: randomUUID() });
      await notifier.notify(lea.id, 'habit_proof', { habit: 'Sport', ask: 'Une photo ?' });
      await notifier.notify(lea.id, 'league', { step: 'up' });
      await notifier.notify(lea.id, 'weekly_review', { petName: 'Nino' });
      expect(kindsSentTo(lea.token)).toEqual(['group_message']);

      const ada = await withDevice('Ada', OLD_BUILD);
      await notifier.notify(ada.id, 'group_message', { name: 'Tom', groupId: randomUUID() });
      expect(kindsSentTo(ada.token)).toEqual([]);
    });
  });
});
