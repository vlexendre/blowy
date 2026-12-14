/**
 * Ajouts du contrat pour les écrans au point près des maquettes W-* (lot 5) : l'âge dans Moi, « Vous deux » d'un lien
 * (compatibilité et son explication), les minimoas des membres d'un groupe. Tout par ajout, rien d'inventé.
 */
import type { ApiClient } from '@blowy/api-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { memoryJws } from '../src/modules/billing/infrastructure/memory-billing';
import { PARIS, type TestWorld, onboardBody, startWorld } from './helpers';

describe('maquette fidèle : données ajoutées', () => {
  let world: TestWorld;
  let alice: { id: string; api: ApiClient };
  let bob: { id: string; api: ApiClient };
  let carol: { id: string; api: ApiClient };

  beforeAll(async () => {
    world = await startWorld();
    alice = world.client();
    bob = world.client();
    carol = world.client();
    const me = await alice.api.me.onboard(onboardBody({ displayName: 'Alice', birthdate: '1996-03-14' }));
    await bob.api.me.onboard(onboardBody({ displayName: 'Bob', inviteCode: me.inviteCode, pet: { name: 'Gaston', species: 'gaston' } }));
    await carol.api.me.onboard(onboardBody({ displayName: 'Carol', inviteCode: me.inviteCode, pet: { name: 'Pia', species: 'pia' } }));
  });
  afterAll(() => world.close());

  it('Moi : l’âge du jour, jamais la date de naissance', async () => {
    const me = await alice.api.me.get();
    expect(me.age).toBe(30);
    expect(JSON.stringify(me)).not.toContain('1996-03-14');
  });

  it('le lien : « Vous deux » (compatibilité avec son explication), seulement dans le détail', async () => {
    const [listed] = await alice.api.links.list();
    expect(listed?.compatibility).toBeUndefined();
    const link = await alice.api.links.get(listed?.id ?? '');
    expect(link.compatibility).toBe(100);
    expect(link.explanation?.common).toHaveLength(3);
    expect(link.explanation?.explore.text).toEqual(expect.any(String));
  });

  it('groupes : les minimoas des membres (espèces seulement)', async () => {
    await alice.api.groups.create({ name: 'Les potes', kind: 'free', memberIds: [bob.id, carol.id] });
    const { groups } = await alice.api.groups.list();
    expect(groups[0]?.memberSpecies).toEqual(['nino']);
  });
});

/**
 * W-B8 : le titre de la feuille de Minimoa+ donne le nombre réel de minimoas compatibles entre 10 et 20 km (après
 * `Audience`). Et 5.1.1(ii) : Minimoa+ (20 km, carte, changement de ville) marche sans la position du téléphone, avec
 * une zone choisie à la main.
 */
describe('maquette fidèle : feuille de Minimoa+', () => {
  const AT_5_KM = { latitude: 48.83, longitude: 2.4 };
  const AT_15_KM = { latitude: 49.0024, longitude: 2.3636 };
  const DAY = 86_400_000;
  let world: TestWorld;
  beforeAll(async () => {
    world = await startWorld();
  });
  afterAll(() => world.close());

  const person = async (name: string, location: { latitude: number; longitude: number }) => {
    const c = world.client();
    await c.api.me.onboard(onboardBody({ displayName: name, location }));
    return c;
  };

  it('« N minimoas compatibles entre 10 et 20 km » : seulement au-delà du rayon gratuit, sans les personnes bloquées', async () => {
    const ana = await person('Ana', PARIS);
    await person('Près', AT_5_KM);
    const far = await person('Loin', AT_15_KM);
    const far2 = await person('Loin2', AT_15_KM);
    world.clock.advanceDays(1);
    const p = await ana.api.plus.paywall();
    expect(p.teaser.compatibleNearby).toBe(3);
    expect(p.teaser.fartherCompatible).toBe(2);
    await ana.api.safety.block(far.id);
    world.clock.advanceDays(1);
    expect((await ana.api.plus.paywall()).teaser.fartherCompatible).toBe(1);
    expect(JSON.stringify(await ana.api.plus.paywall())).not.toContain(far2.id);
  });

  it('5.1.1(ii) : sans la position du téléphone, une zone choisie à la main suffit pour Minimoa+', async () => {
    const c = world.client();
    await c.api.me.onboard(onboardBody({ displayName: 'Sans GPS', location: undefined, consents: { location: false } }));
    await c.api.vision.chooseArea({ label: 'Paris', ...PARIS });
    await person('Loin3', AT_15_KM);
    world.clock.advanceDays(1);
    expect((await c.api.plus.paywall()).teaser.fartherCompatible).toBeGreaterThan(0);
    const now = world.clock.now().getTime();
    await c.api.plus.submitPurchase({
      store: 'apple',
      signedTransaction: memoryJws({
        transactionId: `T-${c.id}`,
        originalTransactionId: `O-${c.id}`,
        bundleId: 'app.blowy',
        productId: 'app.blowy.plus.yearly',
        purchaseDate: now,
        expiresDate: now + 30 * DAY,
        signedDate: now,
        environment: 'Sandbox',
        type: 'Auto-Renewable Subscription',
        appAccountToken: c.id,
      }),
    });
    const suggestions = (await c.api.encounters.list()).suggestions;
    expect(suggestions.length).toBeGreaterThan(0);
    const map = await c.api.vision.map();
    expect(map.status).toBe('ok');
    expect(map.canChangeCity).toBe(true);
    const moved = await c.api.vision.chooseCity({ label: 'Lyon', latitude: 45.764, longitude: 4.8357 });
    expect(moved.consentAt).not.toBeNull();
  });
});

/** W-A7p : le nombre réel de personnes compatibles présentables dans le rayon, et leurs espèces (après `Audience`). */
describe('maquette fidèle : la preuve de l’inscription', () => {
  let world: TestWorld;
  beforeAll(async () => {
    world = await startWorld();
  });
  afterAll(() => world.close());

  it('compte les personnes compatibles dans les 10 km, sans celles qu’on a bloquées ni celles d’au-delà', async () => {
    const ana = world.client();
    await ana.api.me.onboard(onboardBody({ displayName: 'Ana' }));
    const near = world.client();
    await near.api.me.onboard(onboardBody({ displayName: 'Près', location: { latitude: 48.83, longitude: 2.4 }, pet: { name: 'Pia', species: 'pia' } }));
    const near2 = world.client();
    await near2.api.me.onboard(onboardBody({ displayName: 'Près2', location: { latitude: 48.84, longitude: 2.39 } }));
    const far = world.client();
    await far.api.me.onboard(onboardBody({ displayName: 'Loin', location: { latitude: 49.0024, longitude: 2.3636 } }));
    world.clock.advanceDays(1);
    const e = await ana.api.encounters.list();
    expect(e.around?.count).toBe(2);
    expect([...(e.around?.species ?? [])].sort()).toEqual(['nino', 'pia']);
    expect(JSON.stringify(e.around)).not.toContain(near.id);
    await ana.api.safety.block(near2.id);
    world.clock.advanceDays(1);
    expect((await ana.api.encounters.list()).around).toEqual({ count: 1, species: ['pia'] });
  });
});
