/**
 * Villes ouvertes (fondateur, 10/12) : les lieux de toute la France sont importés, mais les plans ne s'ouvrent que
 * dans les villes ouvertes, par réglage dans l'administration (sans code). Ville fermée : « pas encore dans ta ville »
 * et aucun plan ; ouverte par l'équipe (confirmation, journal) : on y pose et on y voit les plans ; une ancienne build
 * ne connaît que les cinq villes de lancement ; fermée de nouveau : hors zone.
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
const CITIES_BUILD = 71;
const ADMIN = 'ops@minimoa.app';
const TASTES: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
const GRENOBLE = { latitude: 45.1885, longitude: 5.7245 };
const CAFE = randomUUID();

describe('Villes ouvertes : France entière, ouvertes par réglage', () => {
  let w: TestWorld;
  let db: MemoryDb;
  const admin = () => createAdminClient({ baseUrl: w.baseUrl, getToken: () => `test:${randomUUID()}:${ADMIN}` });
  const app = (id: string, build: number): ApiClient => createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build }) });
  const person = async (name: string, at = GRENOBLE, build = CITIES_BUILD) => {
    const id = randomUUID();
    const api = app(id, build);
    await api.me.onboard(onboardBody({ displayName: name, gender: 'femme', tastes: TASTES, location: at }));
    const ticket = await api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await api.me.setAvatar(ticket.path);
    return { id, api };
  };

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD), APP_IOS_CITIES_BUILD: String(CITIES_BUILD), ADMIN_EMAILS: ADMIN });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    await w.app.get<PlacesRepository>(PLACES).add({
      id: CAFE, zoneId: 'cp-38000', city: 'grenoble', departement: '38', name: 'Café de la Table Ronde', kind: 'cafe', street: 'place Saint-André', lat: 45.1931, lng: 5.7297,
      cell: cellOf({ lat: 45.1931, lng: 5.7297 }), timezone: 'Europe/Paris', source: 'osm', sourceRef: 'node/38001', status: 'listed', reviewedAt: null, reviewedBy: null,
      createdAt: w.clock.now().toISOString(),
    });
  });
  afterAll(() => w.close());

  it('ville fermée → hors zone ; ouverte par l’administration → plans posés et vus ; ancienne build → les cinq villes ; refermée → hors zone', async () => {
    const lea = await person('Léa');
    const before = await lea.api.plans.home();
    expect(before.cityOpen).toBe(false);
    expect(before.openCities?.some((c) => c.id === 'grenoble')).toBe(false);
    expect(await errorCode(lea.api.plans.pose({ title: 'Café et mots croisés', day: 'tonight', time: '20:00', placeId: CAFE, capacity: 4 }))).toBe('place_unlisted');

    // L'équipe ouvre Grenoble : la commune a un lieu validé ; confirmation exigée ; journal.
    const cities = await admin().cities();
    expect(cities.candidates.find((c) => c.id === 'grenoble')).toMatchObject({ departement: '38', listed: 1 });
    expect(await errorCode(admin().setCity('grenoble', { open: true, confirm: false as unknown as true, name: 'Grenoble' }))).toBe('invalid');
    const opened = await admin().setCity('grenoble', { open: true, confirm: true, name: 'Grenoble' });
    expect(opened).toMatchObject({ id: 'grenoble', name: 'Grenoble', departement: '38', open: true, openedBy: ADMIN, places: { listed: 1 } });
    expect(db.auditLog.at(-1)).toMatchObject({ action: 'city_open', adminEmail: ADMIN });

    const after = await lea.api.plans.home();
    expect(after).toMatchObject({ cityOpen: true, cityId: 'grenoble', cityName: 'Grenoble', city: 'lyon' });
    expect(after.openCities?.find((c) => c.id === 'grenoble')).toMatchObject({ mine: true, open: true, center: { latitude: 45.19, longitude: 5.73 } });
    expect(after.openCities?.find((c) => c.id === 'paris')?.center).toEqual({ latitude: 48.86, longitude: 2.35 });
    const posed = await lea.api.plans.pose({ title: 'Café et mots croisés', day: 'tonight', time: '20:00', placeId: CAFE, capacity: 4 });
    const nora = await person('Nora');
    expect((await nora.api.plans.home({ moment: 'tonight' })).plans.some((p) => p.id === posed.id)).toBe(true);
    // Une personne de Paris (gratuite) ne la voit pas d'office et ne peut pas demander Grenoble.
    const paul = await person('Paul', { latitude: 48.8632, longitude: 2.3622 });
    expect((await paul.api.plans.home()).cityId).toBe('paris');
    expect(await errorCode(paul.api.plans.home({ cityId: 'grenoble' }))).toBe('forbidden');
    // Une ancienne build (avant les villes quelconques) : les cinq villes seulement, Grenoble reste hors zone.
    const old = await person('Inès', GRENOBLE, PLANS_BUILD);
    expect((await old.api.plans.home()).cityOpen).toBe(false);
    // Aperçu public : la ville ouverte du point.
    const anon = createApiClient({ baseUrl: w.baseUrl, getClientInfo: () => ({ platform: 'ios', build: CITIES_BUILD }) });
    const seen = await anon.plans.preview({ latitude: GRENOBLE.latitude, longitude: GRENOBLE.longitude });
    expect(seen.openCity).toEqual({ id: 'grenoble', name: 'Grenoble', center: { latitude: 45.19, longitude: 5.73 } });
    // Hors des villes ouvertes : aucune ville, mais la liste des villes ouvertes et leur centre (état « hors ville »).
    const away = await anon.plans.preview({ latitude: 43.6, longitude: 1.44 });
    expect(away.openCity).toBeNull();
    expect(away.openCities?.map((c) => c.id).sort()).toEqual(['bordeaux', 'grenoble', 'lille', 'lyon', 'marseille', 'paris']);
    expect(away.openCities?.every((c) => Number.isInteger(c.center.latitude * 100))).toBe(true);

    // L'équipe referme Grenoble : hors zone de nouveau.
    await admin().setCity('grenoble', { open: false, confirm: true });
    expect(db.auditLog.at(-1)).toMatchObject({ action: 'city_close' });
    expect((await nora.api.plans.home()).cityOpen).toBe(false);
    expect(await errorCode(nora.api.plans.home({ cityId: 'grenoble' }))).toBe('not_found');
  });

  it('« Proposer un lieu » dans une ville ouverte hors des quartiers de la liste : zone par code postal, département écrit, en draft', async () => {
    await admin().setCity('grenoble', { open: true, confirm: true });
    const zoe = await person('Zoé');
    const point = { latitude: 45.1916, longitude: 5.7311 };
    // Sans code postal (aucun quartier de la liste ici) : on le demande.
    const missing = await apiError(zoe.api.plans.proposePlace({ name: 'Jardin de ville', kind: 'parc', point }));
    expect(missing).toMatchObject({ code: 'content_refused', message: 'Ajoute le code postal du lieu.' });
    // Un code postal d'un autre département : trop loin.
    expect((await apiError(zoe.api.plans.proposePlace({ name: 'Jardin de ville', kind: 'parc', point, postcode: '69001' }))).message).toMatch(/trop loin/);
    const ok = await zoe.api.plans.proposePlace({ name: 'Jardin de ville', kind: 'parc', point, postcode: '38000' });
    expect(db.planPlaces.get(ok.id)).toMatchObject({ status: 'draft', source: 'suggestion', city: 'grenoble', departement: '38', zoneId: 'cp-38000', proposedBy: zoe.id });
    // Le contrôle anti-domicile tient toujours (position réelle) : à quelques mètres de chez moi, refusé.
    expect((await apiError(zoe.api.plans.proposePlace({ name: 'Le comptoir', kind: 'bar', point: GRENOBLE, postcode: '38000' }))).message).toMatch(/jamais chez quelqu’un/);
    await admin().setCity('grenoble', { open: false, confirm: true });
  });

  it('administration « Lieux » : par département et par type, comptes par statut, validation par lot', async () => {
    const repo = w.app.get<PlacesRepository>(PLACES);
    const ids = [randomUUID(), randomUUID(), randomUUID()];
    for (const [i, id] of ids.entries())
      await repo.add({
        id, zoneId: 'cp-42000', city: 'saint-etienne', departement: '42', name: `Bar ${i}`, kind: i < 2 ? 'bar' : 'parc', street: null, lat: 45.44 + i / 1000, lng: 4.39,
        cell: cellOf({ lat: 45.44, lng: 4.39 }), timezone: 'Europe/Paris', source: 'osm', sourceRef: `node/42${i}`, status: 'draft', reviewedAt: null, reviewedBy: null, createdAt: w.clock.now().toISOString(),
      });
    const byDept = await admin().places({ departement: '42' });
    expect(byDept.counts).toEqual({ draft: 3, listed: 0, retired: 0 });
    const bars = await admin().places({ departement: '42', kind: 'bar' });
    expect(bars.items.map((p) => p.departement)).toEqual(['42', '42']);
    await admin().reviewPlaces({ ids: bars.items.map((p) => p.id), decision: 'list', publicPlace: true });
    expect((await admin().places({ cityId: 'saint-etienne' })).counts).toEqual({ draft: 1, listed: 2, retired: 0 });
    expect(db.auditLog.filter((e) => e.action === 'place_list').length).toBeGreaterThanOrEqual(2);
    // Sans ville ni département : refusé.
    expect(await errorCode(admin().places({}))).toBe('invalid');
  });
});
