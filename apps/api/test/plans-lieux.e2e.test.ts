/**
 * Lieux (ADR 0001 §7, lot 3), en mémoire : « Proposer un lieu » (contrôle anti-domicile, ville, texte, trois par jour),
 * vue « Lieux » de l'administration (par ville, valider avec « lieu public » confirmé, refuser, corriger), mention
 * OpenStreetMap là où des lieux en viennent, chiffres des plans par ville et par semaine.
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createAdminClient, createApiClient } from '@blowy/api-client';
import type { TastesAnswers } from '@blowy/contract';
import { cellOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES } from '../src/modules/plans/tokens';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, apiError, errorCode, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const ADMIN = 'ops@minimoa.app';
const TASTES: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
/** Square du Temple : à plus de 250 m de la zone de domicile de test. */
const SQUARE = { latitude: 48.8645, longitude: 2.3605 };

describe('Lieux : proposer, relire, mention OpenStreetMap, chiffres', () => {
  let w: TestWorld;
  let db: MemoryDb;
  const admin = () => createAdminClient({ baseUrl: w.baseUrl, getToken: () => `test:${randomUUID()}:${ADMIN}` });
  const person = async (name: string) => {
    const id = randomUUID();
    const api: ApiClient = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    await api.me.onboard(onboardBody({ displayName: name, gender: 'femme', tastes: TASTES }));
    const ticket = await api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await api.me.setAvatar(ticket.path);
    return { id, api };
  };

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD), ADMIN_EMAILS: ADMIN });
    db = w.app.get<MemoryDb>(MEMORY_DB);
  });
  afterAll(() => w.close());

  it('proposer : un lieu public part dans la file « à valider » ; domicile, texte privé, autre ville refusés ; trois par jour', async () => {
    const me = await person('Lou');
    const ok = await me.api.plans.proposePlace({ name: 'Square du Temple', kind: 'parc', street: 'rue de Bretagne', point: SQUARE, note: 'à côté du kiosque' });
    expect(ok.status).toBe('draft');
    expect(db.planPlaces.get(ok.id)).toMatchObject({ source: 'suggestion', status: 'draft', proposedBy: me.id, city: 'paris', note: 'à côté du kiosque' });
    // Jamais proposé à quiconque avant relecture.
    expect((await me.api.plans.places({ q: 'Temple' })).places.some((p) => p.id === ok.id)).toBe(false);
    // Domicile : à quelques mètres de ma zone de domicile, ou un texte qui en parle.
    const near = await apiError(me.api.plans.proposePlace({ name: 'Le comptoir', kind: 'bar', point: { latitude: 48.8675, longitude: 2.3637 } }));
    expect(near.code).toBe('content_refused');
    expect(near.message).toMatch(/jamais chez quelqu’un/);
    expect(await errorCode(me.api.plans.proposePlace({ name: 'Mon appart', kind: 'bar', point: SQUARE }))).toBe('content_refused');
    expect(await errorCode(me.api.plans.proposePlace({ name: 'Le bar', kind: 'bar', point: SQUARE, note: 'appelle-moi au 06 12 34 56 78' }))).toBe('content_refused');
    // Une autre ville.
    const lyon = await apiError(me.api.plans.proposePlace({ name: 'Parc de la Tête d’Or', kind: 'parc', point: { latitude: 45.777, longitude: 4.855 } }));
    expect(lyon.message).toMatch(/trop loin/);
    await me.api.plans.proposePlace({ name: 'Café des Arts', kind: 'cafe', point: SQUARE });
    await me.api.plans.proposePlace({ name: 'Bistrot du coin', kind: 'bistrot', point: SQUARE });
    expect(await errorCode(me.api.plans.proposePlace({ name: 'Encore un', kind: 'cafe', point: SQUARE }))).toBe('rate_limited');
  });

  it('revue globale M2 : sans position réelle, pas de contrôle des 250 m (relecture humaine) ; la limite du jour tient sous des envois simultanés', async () => {
    const lost = await person('Nour');
    await lost.api.vision.forgetLocation();
    const ok = await lost.api.plans.proposePlace({ name: 'Square du Temple', kind: 'parc', point: SQUARE });
    expect(db.planPlaces.get(ok.id)).toMatchObject({ status: 'draft', source: 'suggestion', proposedBy: lost.id });
    // Une ville choisie à la main : son centre n'est pas un domicile, un lieu tout près passe.
    const manual = await person('Inès');
    const place = db.profilePlaces.get(manual.id)!;
    db.profilePlaces.set(manual.id, { ...place, source: 'manual', home: { lat: 48.8675, lng: 2.3637 } });
    const near = await manual.api.plans.proposePlace({ name: 'Le comptoir', kind: 'bar', point: { latitude: 48.8675, longitude: 2.3637 } });
    expect(near.status).toBe('draft');
    // Cinq envois en même temps : trois passent, jamais plus.
    const busy = await person('Iris');
    const names = ['Café Un', 'Café Deux', 'Café Trois', 'Café Quatre', 'Café Cinq'];
    const results = await Promise.allSettled(names.map((name) => busy.api.plans.proposePlace({ name, kind: 'cafe', point: SQUARE })));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect([...db.planPlaces.values()].filter((p) => p.proposedBy === busy.id)).toHaveLength(3);
  });

  it('administration : par ville, propositions d’abord ; valider exige « lieu public » ; corriger ; refuser ; jamais qui a proposé', async () => {
    const list = await admin().places('paris');
    expect(list.counts.draft).toBeGreaterThanOrEqual(3);
    expect(list.items[0]?.source).toBe('suggestion');
    expect(JSON.stringify(list)).not.toMatch(/proposedBy|proposed_by/);
    const square = list.items.find((p) => p.name === 'Square du Temple')!;
    expect(await errorCode(admin().reviewPlaces({ ids: [square.id], decision: 'list' }))).toBe('invalid');
    await admin().editPlace(square.id, { name: 'Square du Temple – Elie Wiesel', street: 'rue Perrée' });
    expect((await admin().reviewPlaces({ ids: [square.id], decision: 'list', publicPlace: true })).changed).toBe(1);
    expect(db.planPlaces.get(square.id)).toMatchObject({ status: 'listed', name: 'Square du Temple – Elie Wiesel', reviewedBy: ADMIN });
    const other = list.items.find((p) => p.name === 'Café des Arts')!;
    await admin().reviewPlaces({ ids: [other.id], decision: 'retire' });
    expect(db.planPlaces.get(other.id)?.status).toBe('retired');
    // Chaque décision au journal de l'équipe, avec son action propre (aucune personne visée).
    const kinds = db.auditLog.slice(-3).map((e) => e.action);
    expect(kinds).toEqual(['place_edit', 'place_list', 'place_retire']);
    expect(db.auditLog.at(-3)?.reason).toMatch(/nom : « Square du Temple » → « Square du Temple – Elie Wiesel »/);
    expect(db.auditLog.at(-1)).toMatchObject({ adminEmail: ADMIN, targetUserId: null });
    const page = await admin().audit({ action: 'place_list' });
    expect(page.items[0]).toMatchObject({ action: 'dismiss', kind: 'place_list' });
    // Réservé à l'équipe.
    const outsider = createAdminClient({ baseUrl: w.baseUrl, getToken: () => `test:${randomUUID()}:quelquun@exemple.fr` });
    expect(await errorCode(outsider.places('paris'))).toBe('forbidden');
  });

  it('mention OpenStreetMap : sous une liste qui contient un lieu importé, et avec le lieu d’une place confirmée', async () => {
    const me = await person('Iris');
    expect((await me.api.plans.places({})).attribution ?? null).toBeNull();
    const id = randomUUID();
    await w.app.get<PlacesRepository>(PLACES).add({
      id, zoneId: 'paris-3', city: 'paris', name: 'Le Progrès', kind: 'bar', street: 'rue de Bretagne', lat: 48.8634, lng: 2.3627,
      cell: cellOf({ lat: 48.8634, lng: 2.3627 }), timezone: 'Europe/Paris', source: 'osm', sourceRef: 'node/42', status: 'listed', reviewedAt: null, reviewedBy: null,
      createdAt: w.clock.now().toISOString(),
    });
    expect((await me.api.plans.places({})).attribution).toBe('© les contributeurs d’OpenStreetMap');
    const p = await me.api.plans.pose({ title: 'Un verre au Progrès', day: 'tonight', time: '20:00', placeId: id, capacity: 4 });
    expect(p.venue?.attribution).toBe('© les contributeurs d’OpenStreetMap');
  });

  it('chiffres des plans : par ville et par semaine, agrégés', async () => {
    const stats = await admin().planStats(4);
    expect(stats.totals.posed).toBeGreaterThanOrEqual(1);
    const row = stats.rows.find((r) => r.city === 'paris');
    expect(row).toMatchObject({ posed: 1, confirmed: 0, confirmationRate: null });
    expect(JSON.stringify(stats)).not.toMatch(/Un verre au Progrès/);
  });
});
