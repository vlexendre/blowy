/**
 * Plans : demandes de l'app (D1–D5), contre-revue (« Tu es » à l'inscription, rattrapage de la photo), série sobre
 * et signaux de soin, plans de démo (local seulement). En mémoire.
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { TastesAnswers } from '@blowy/contract';
import { type Gender, cellOf, dayOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AccountGate } from '../src/modules/admin/application/account-gate';
import type { MemoryPusher } from '../src/integrations/push/memory-pusher';
import { PUSHER } from '../src/integrations/push/pusher';
import { PhotoCheck } from '../src/modules/moderation/photo-check';
import { PlanJobs } from '../src/modules/plans/application/plan.jobs';
import { ModerationJobs } from '../src/modules/moderation/moderation.jobs';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES } from '../src/modules/plans/tokens';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB, STORAGE } from '../src/shared/tokens';
import type { Storage } from '../src/integrations/storage/ports';
import { type TestWorld, apiError, errorCode, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const TASTES: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
const BAR = randomUUID();

describe('Plans : demandes de l’app et contre-revue', () => {
  let w: TestWorld;
  let db: MemoryDb;
  const app = (id: string, build = PLANS_BUILD): ApiClient => createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build }) });
  const person = async (name: string, gender: Gender, build = PLANS_BUILD) => {
    const id = randomUUID();
    const api = app(id, build);
    await api.me.onboard(onboardBody({ displayName: name, gender, tastes: TASTES }));
    const ticket = await api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await api.me.setAvatar(ticket.path);
    return { id, api };
  };
  const pose = (api: ApiClient, time: string, title: string) => api.plans.pose({ title, day: 'tonight', time, placeId: BAR, capacity: 6 });

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    await w.app.get<PlacesRepository>(PLACES).add({
      id: BAR, zoneId: 'paris-3', city: 'paris', name: 'Le Petit Zinc', kind: 'bar', street: 'rue de Bretagne', lat: 48.8632, lng: 2.3622,
      cell: cellOf({ lat: 48.8632, lng: 2.3622 }), timezone: 'Europe/Paris', source: 'team', sourceRef: null, status: 'listed', reviewedAt: null, reviewedBy: null,
      createdAt: w.clock.now().toISOString(),
    });
  });
  afterAll(() => w.close());

  it('D5. signaler un plan sans connaître qui le pose, viser une place par sa clé, bloquer par la clé sans rien révéler', async () => {
    const host = await person('Camille', 'femme');
    const tom = await person('Tom', 'homme');
    const curieux = await person('Malo', 'homme');
    const p = await pose(host.api, '20:00', 'Qui pour refaire le monde');
    await tom.api.plans.join(p.id);
    // Plan signalé, sans personne : qui pose est visé ; motif propre aux plans ; `reports.plan_id` rempli.
    await curieux.api.safety.report({ planId: p.id, reason: 'titre' });
    const r1 = db.reports.at(-1);
    expect(r1).toMatchObject({ targetUser: host.id, planId: p.id, reason: 'titre', reporter: curieux.id });
    // Une place floue, par sa clé : le serveur retrouve la personne.
    const seen = await curieux.api.plans.get(p.id);
    const tomSeat = seen.seats.find((s) => !s.host);
    expect(tomSeat?.userId).toBeNull();
    await curieux.api.safety.report({ planId: p.id, seatKey: tomSeat!.key, reason: 'pas_la_photo' });
    expect(db.reports.at(-1)).toMatchObject({ targetUser: tom.id, planId: p.id, reason: 'pas_la_photo' });
    expect(await errorCode(curieux.api.safety.report({ planId: p.id, seatKey: 'inconnue-123', reason: 'autre' }))).toBe('not_found');
    expect(await errorCode(curieux.api.safety.report({ reason: 'autre' }))).toBe('invalid');
    // Bloquer par la clé : fait ; « Personnes bloquées » le montre sans prénom ni visage, sous une référence opaque.
    await curieux.api.plans.block(p.id, tomSeat!.key);
    expect(db.blocks.get(`${curieux.id}:${tom.id}`)?.viaPlan).toBe(true);
    const [entry] = await curieux.api.safety.blocks();
    expect(entry?.kind).toBe('plan');
    expect(entry?.displayName).toMatch(/^Une personne du plan « Qui pour refaire le monde » · /);
    expect(entry?.userId).not.toBe(tom.id);
    expect(JSON.stringify(entry)).not.toContain('Tom');
    expect(await errorCode(curieux.api.plans.get(p.id))).toBe('not_found');
    // Titre retiré : la ligne ne le cite plus.
    db.plans.set(p.id, { ...db.plans.get(p.id)!, titleReview: 'removed' });
    expect((await curieux.api.safety.blocks())[0]?.displayName).toMatch(/^Une personne d’un plan du /);
    db.plans.set(p.id, { ...db.plans.get(p.id)!, titleReview: 'pending' });
    // Levable, par la référence.
    await curieux.api.safety.unblock(entry!.userId);
    expect(db.blocks.has(`${curieux.id}:${tom.id}`)).toBe(false);
    expect((await curieux.api.plans.get(p.id)).id).toBe(p.id);
    // La clé est propre au plan : la même personne a une autre clé ailleurs.
    const p2 = await pose(tom.api, '22:30', 'Dernier verre au comptoir');
    const keyElsewhere = (await host.api.plans.get(p2.id)).seats.find((s) => s.host)?.key;
    expect(keyElsewhere).not.toBe(tomSeat!.key);
  });

  it('D1, D2. pile de visages des cartes (floue, sans prénom) et seuil de confirmation de la fiche', async () => {
    const host = await person('Inès', 'femme');
    const p = await pose(host.api, '21:00', 'Belote et chocolat chaud');
    const viewer = await person('Sam', 'non_binaire');
    const card = (await viewer.api.plans.home()).plans.find((c) => c.id === p.id);
    expect(card?.faces).toHaveLength(1);
    expect(card?.faces?.[0]?.face).not.toBe('clear');
    expect(JSON.stringify(card?.faces)).not.toContain('Inès');
    expect((await viewer.api.plans.get(p.id)).minTable).toBe(2);
  });

  it('C10, revue globale C1 : Minimoa+ voit nets les visages des places confirmées, sans prénom ; jamais prénom et visage net ensemble avant confirmation (qui pose reste flou)', async () => {
    const host = await person('Rose', 'femme');
    const p = await pose(host.api, '19:00', 'Quiz musical au comptoir');
    const guest = await person('Léonie', 'femme');
    expect(await guest.api.plans.join(p.id)).toMatchObject({ my: 'confirmed' });
    const libre = await person('Paul', 'homme');
    const plus = await person('Agathe', 'femme');
    db.profiles.set(plus.id, { ...db.profiles.get(plus.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    const free = await libre.api.plans.get(p.id);
    expect(free.seats.every((s) => s.face !== 'clear')).toBe(true);
    const seen = await plus.api.plans.get(p.id);
    // Qui pose : prénom public, donc jamais net par Minimoa+.
    const hostSeat = seen.seats.find((s) => s.host)!;
    expect(hostSeat.displayName).toBe('Rose');
    expect(hostSeat.face).not.toBe('clear');
    // Une autre place : nette, sans prénom ni identifiant.
    const guestSeat = seen.seats.find((s) => !s.host)!;
    expect(guestSeat).toMatchObject({ face: 'clear', displayName: null, userId: null });
    // Aucune place ne porte à la fois un prénom et un visage net.
    for (const x of seen.seats) expect(x.displayName !== null && x.face === 'clear').toBe(false);
    expect(seen.venue).toBeNull();
    const card = (await plus.api.plans.home()).plans.find((c) => c.id === p.id);
    expect(card?.faces?.find((f) => f.face === 'clear')).toBeTruthy();
    // La route des visages suit la même règle : la place de qui pose est servie floue.
    const url = new URL(hostSeat.avatarUrl!);
    const bytes = Buffer.from(await (await fetch(`${w.baseUrl}${url.pathname}${url.search}`)).arrayBuffer()).toString('latin1');
    expect(bytes).toContain('plan-blur:');
  });

  it('revue globale I3 : une invitée seule en attente reste floue pour un membre Minimoa+, carte et route des visages comprises', async () => {
    const host = await person('Marc', 'homme');
    const p = await pose(host.api, '19:30', 'Billard et limonade');
    const guest = await person('Inès', 'femme');
    expect(await guest.api.plans.join(p.id)).toMatchObject({ my: 'pending' });
    const plus = await person('Jeanne', 'femme');
    db.profiles.set(plus.id, { ...db.profiles.get(plus.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    const seen = await plus.api.plans.get(p.id);
    expect(seen.seats.length).toBe(2);
    expect(seen.seats.every((s) => s.face !== 'clear')).toBe(true);
    const card = (await plus.api.plans.home()).plans.find((c) => c.id === p.id);
    expect(card?.faces?.every((f) => f.face !== 'clear')).toBe(true);
    const waiting = seen.seats.find((s) => !s.host)!;
    expect(waiting).toMatchObject({ displayName: null, userId: null });
    const url = new URL(waiting.avatarUrl!);
    const bytes = Buffer.from(await (await fetch(`${w.baseUrl}${url.pathname}${url.search}`)).arrayBuffer()).toString('latin1');
    expect(bytes).toContain('plan-blur:');
    // D9 : rien à gagner avec Minimoa+ tant que la seule autre place attend (aucun indice sur elle).
    const free = await person('Louis', 'homme');
    expect((await free.api.plans.get(p.id)).plusFaces).toBe(0);
    // Une fois la place confirmée (une autre femme s'assoit), elle devient nette pour Minimoa+, toujours sans prénom.
    const other = await person('Salomé', 'femme');
    await other.api.plans.join(p.id);
    expect((await free.api.plans.get(p.id)).plusFaces).toBe(1);
    expect((await plus.api.plans.get(p.id)).plusFaces).toBe(0);
    // Une place confirmée de la tablée : elle voit déjà les visages, Minimoa+ n'y changerait rien.
    expect((await other.api.plans.get(p.id)).plusFaces).toBe(0);
    const after = await plus.api.plans.get(p.id);
    expect(after.seats.filter((s) => !s.host).every((s) => s.face === 'clear' && s.displayName === null)).toBe(true);
    expect(after.seats.find((s) => s.host)?.face).not.toBe('clear');
  });

  it('ADR §11 : plus de qui pose ni de place (comptes supprimés) → le plan est supprimé par le minuteur', async () => {
    const host = await person('Solène', 'femme');
    const p = await pose(host.api, '22:15', 'Tarot au comptoir');
    const guest = await person('Yasmine', 'femme');
    await guest.api.plans.join(p.id);
    await host.api.me.remove();
    await w.app.get(PlanJobs).runDue(w.clock.now());
    // Une place reste (Yasmine) : le plan est gardé.
    expect(db.plans.has(p.id)).toBe(true);
    await guest.api.me.remove();
    await w.app.get(PlanJobs).runDue(w.clock.now());
    expect(db.plans.has(p.id)).toBe(false);
    expect([...db.planSeats.values()].some((x) => x.planId === p.id)).toBe(false);
  });

  it('contre-revue : GET /v1/plans a sa limite de débit par personne (lecture d’une ville entière)', async () => {
    const who = await person('Basile', 'homme');
    for (let i = 0; i < 60; i++) await who.api.plans.home();
    expect(await errorCode(who.api.plans.home())).toBe('rate_limited');
    w.clock.advanceMinutes(2);
    expect((await who.api.plans.home()).plans).toBeDefined();
  });

  it('D7 « Tu parles » : langues à l’inscription, lues dans Me.identity, remplacées, effacées ; format vérifié', async () => {
    const id = randomUUID();
    const api = app(id);
    const me = await api.me.onboard(onboardBody({ displayName: 'Lina', gender: 'femme', tastes: TASTES, languages: ['fr', 'en', 'fr'] }));
    expect(me.identity.languages).toEqual(['fr', 'en']);
    expect((await api.me.update({ languages: ['es'] })).identity.languages).toEqual(['es']);
    expect((await api.me.get()).identity.languages).toEqual(['es']);
    expect(await errorCode(api.me.update({ languages: ['français'] }))).toBe('invalid');
    expect(await errorCode(api.me.update({ languages: ['aa', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg'] }))).toBe('invalid');
    expect((await api.me.update({ languages: [] })).identity.languages).toEqual([]);
    expect(db.profiles.get(id)?.languages).toEqual([]);
  });

  it('D8 aperçu public (sans compte) : vrais plans de la ville, ni prénom, ni visage, ni lieu ; titre non relu neutre ; état vide honnête', async () => {
    const host = await person('Albane', 'femme');
    const relu = await pose(host.api, '21:05', 'Pétanque et citronnade');
    db.plans.set(relu.id, { ...db.plans.get(relu.id)!, titleReview: 'ok' });
    const other = await person('Bérénice', 'femme');
    const brut = await pose(other.api, '21:10', 'Titre pas encore relu');
    const filles = await person('Chloé', 'femme');
    const entre = await filles.api.plans.pose({ title: 'Entre nous ce soir', day: 'tonight', time: '21:15', placeId: BAR, capacity: 6, womenOnly: true });
    const anon = createApiClient({ baseUrl: w.baseUrl, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    const seen = await anon.plans.preview({ latitude: 48.8632, longitude: 2.3622 });
    expect(seen.city).toMatchObject({ id: 'paris' });
    expect(seen.zone?.id).toBe('paris-3');
    expect(seen.plans.length).toBeLessThanOrEqual(3);
    const all = JSON.stringify(seen);
    for (const word of ['Albane', 'Bérénice', 'Chloé', 'Le Petit Zinc', 'rue de Bretagne', 'Entre nous ce soir', 'Titre pas encore relu', host.id, other.id, 'avatar']) expect(all).not.toContain(word);
    expect(seen.plans.every((x) => x.pets.every((pet) => pet.name === ''))).toBe(true);
    // Le nombre : tous les plans ouverts de la ville montrables publiquement, sans « Entre filles ».
    const live = [...db.plans.values()].filter((x) => ['open', 'confirmed'].includes(x.status) && !x.womenOnly && !x.hiddenAt && x.titleReview !== 'removed' && x.zoneId.startsWith('paris'));
    expect(seen.count).toBeLessThanOrEqual(live.length);
    expect(seen.count).toBeGreaterThanOrEqual(2);
    // Plus que trois plans à l'affiche ? Le titre relu est montré tel quel s'il est parmi eux ; sinon des titres neutres.
    const byCity = await anon.plans.preview({ city: 'paris' });
    expect(byCity.count).toBe(seen.count);
    expect(byCity.plans.every((x) => x.title !== 'Titre pas encore relu' && x.title !== 'Entre nous ce soir')).toBe(true);
    expect(entre.id).toBeTruthy();
    expect(brut.id).toBeTruthy();
    // Une ville sans plan : vide, sans rien inventer ; hors des cinq villes : aucune ville.
    expect(await anon.plans.preview({ city: 'lille' })).toMatchObject({ city: { id: 'lille', name: 'Lille' }, openCity: { id: 'lille', name: 'Lille', center: { latitude: 50.63, longitude: 3.06 } }, zone: null, count: 0, plans: [] });
    expect(await anon.plans.preview({ latitude: 43.6, longitude: 1.44 })).toMatchObject({ city: null, openCity: null, zone: null, count: 0, plans: [] });
  });

  it('D8 : titre relu montré, titre non relu remplacé (« Un plan dans un bar »)', async () => {
    // Seule dans une ville vide de plans : Marseille, un lieu de passage.
    const MARS = randomUUID();
    await w.app.get<PlacesRepository>(PLACES).add({
      id: MARS, zoneId: 'marseille-1', city: 'marseille', name: 'Le Comptoir du Port', kind: 'bar', street: 'quai du Port', lat: 43.2965, lng: 5.3698,
      cell: cellOf({ lat: 43.2965, lng: 5.3698 }), timezone: 'Europe/Paris', source: 'team', sourceRef: null, status: 'listed', reviewedAt: null, reviewedBy: null,
      createdAt: w.clock.now().toISOString(),
    });
    const a = await person('Dalia', 'femme');
    db.profiles.set(a.id, { ...db.profiles.get(a.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    const p1 = await a.api.plans.pose({ title: 'Apéro sur le quai', day: 'tonight', time: '20:40', placeId: MARS, capacity: 6 });
    db.plans.set(p1.id, { ...db.plans.get(p1.id)!, titleReview: 'ok' });
    const b = await person('Elsa', 'femme');
    db.profiles.set(b.id, { ...db.profiles.get(b.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    await b.api.plans.pose({ title: 'Mon titre à moi', day: 'tonight', time: '20:50', placeId: MARS, capacity: 6 });
    const anon = createApiClient({ baseUrl: w.baseUrl, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    const r = await anon.plans.preview({ city: 'marseille' });
    expect(r.count).toBe(2);
    expect(r.plans.map((x) => x.title)).toEqual(['Apéro sur le quai', 'Un plan dans un bar']);
    expect(JSON.stringify(r)).not.toMatch(/Dalia|Elsa|Comptoir du Port|quai du Port/);
  });

  it('D10 : retrouver un plan par son code de partage (connecté), seulement s’il est visible pour moi ; limité', async () => {
    const host = await person('Ophélie', 'femme');
    const p = await pose(host.api, '21:20', 'Quiz au comptoir');
    const code = db.plans.get(p.id)!.shareCode!;
    const reader = await person('Pierre', 'homme');
    expect(await reader.api.plans.byCode(code)).toEqual({ planId: p.id });
    // Bloqué par qui pose : introuvable, comme un code inconnu.
    const blocked = await person('Quentin', 'homme');
    await host.api.safety.block(blocked.id);
    expect(await errorCode(blocked.api.plans.byCode(code))).toBe('not_found');
    expect(await errorCode(reader.api.plans.byCode('ZZZZZZZZ'))).toBe('not_found');
    // « Entre filles » : introuvable pour un homme.
    const f = await person('Romane', 'femme');
    const entre = await f.api.plans.pose({ title: 'Entre nous', day: 'tonight', time: '21:25', placeId: BAR, capacity: 6, womenOnly: true });
    expect(await errorCode(reader.api.plans.byCode(db.plans.get(entre.id)!.shareCode!))).toBe('not_found');
    // Sans compte : refusé.
    const anon = createApiClient({ baseUrl: w.baseUrl, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    expect(await errorCode(anon.plans.byCode(code))).toBe('unauthorized');
    // Limite de débit par personne (on n'essaie pas les codes en masse).
    const spam = await person('Sacha', 'homme');
    for (let i = 0; i < 30; i++) await spam.api.plans.byCode(code).catch(() => null);
    expect(await errorCode(spam.api.plans.byCode(code))).toBe('rate_limited');
  });

  it('revue C1 : aucune réponse des plans ne porte l’identifiant d’une place non nommée, adresses des visages comprises', async () => {
    const host = await person('Rose', 'femme');
    const guest = await person('Mila', 'femme');
    const p = await pose(host.api, '20:30', 'Pétanque sous les lampions');
    await guest.api.plans.join(p.id);
    const viewer = await person('Lou', 'femme');
    const plus = await person('Anna', 'femme');
    db.profiles.set(plus.id, { ...db.profiles.get(plus.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    for (const who of [viewer, plus]) {
      const bodies = JSON.stringify([await who.api.plans.get(p.id), await who.api.plans.home()]);
      for (const id of [host.id, guest.id]) expect(bodies).not.toContain(id);
      expect(bodies).not.toMatch(/avatars\/|blurred\//);
    }
    // L'image passe par la route signée : nette pour Minimoa+ (photo contrôlée, place autre que qui pose), lisible
    // seulement avec sa signature.
    const seen = await plus.api.plans.get(p.id);
    const seat = seen.seats.find((x) => !x.host)!;
    expect(seat.face).toBe('clear');
    const url = new URL(seat.avatarUrl!);
    const ok = await fetch(`${w.baseUrl}${url.pathname}${url.search}`);
    expect(ok.status).toBe(200);
    expect(ok.headers.get('cache-control')).toBe('private, max-age=300');
    const forged = new URL(url.toString());
    forged.searchParams.set('u', viewer.id);
    expect((await fetch(`${w.baseUrl}${forged.pathname}${forged.search}`)).status).toBe(404);
    w.clock.advanceMinutes(11);
    expect((await fetch(`${w.baseUrl}${url.pathname}${url.search}`)).status).toBe(404);
  });

  it('revue I1, mineur 5 : sans clé de place, `userId` ne vise qu’une personne nommée pour moi ; sinon qui pose, sans oracle', async () => {
    const host = await person('Iris', 'femme');
    const guest = await person('Noa', 'femme');
    const p = await pose(host.api, '21:30', 'Jeux de société au bar');
    await guest.api.plans.join(p.id);
    const curieux = await person('Paul', 'homme');
    await curieux.api.safety.report({ planId: p.id, userId: guest.id, reason: 'autre' });
    expect(db.reports.at(-1)).toMatchObject({ targetUser: host.id, planId: p.id, reporter: curieux.id });
    await curieux.api.safety.report({ planId: p.id, userId: randomUUID(), reason: 'autre' });
    expect(db.reports.at(-1)).toMatchObject({ targetUser: host.id, planId: p.id });
    // Une personne nommée pour moi (tablée confirmée, discussion ouverte) : visée par son identifiant.
    await host.api.safety.report({ planId: p.id, userId: guest.id, reason: 'autre' });
    expect(db.reports.at(-1)).toMatchObject({ targetUser: guest.id, reporter: host.id });
  });

  it('places non nommées (D1) : l’espèce seule du minimoa, vignette floue propre au plan, images ré-encodées', async () => {
    const host = await person('Léa', 'femme');
    const guest = await person('Marc', 'homme');
    const p1 = await pose(host.api, '18:30', 'Apéro au comptoir');
    const other = await person('Zoé', 'femme');
    const p2 = await pose(other.api, '22:45', 'Partie de fléchettes');
    await guest.api.plans.join(p1.id);
    await guest.api.plans.join(p2.id);
    const viewer = await person('Yann', 'homme');
    // Fiche : qui pose garde son minimoa ; la place non nommée, l'espèce seule.
    const seen = await viewer.api.plans.get(p1.id);
    const hostSeat = seen.seats.find((x) => x.host)!;
    const guestSeat = seen.seats.find((x) => !x.host)!;
    expect(hostSeat.pet.name).toBe('Nino');
    expect(guestSeat.pet).toEqual({ name: '', species: 'nino', form: 'equilibre', mood: 'neutre', outfit: {} });
    // Pile de la carte : même règle.
    const card = (await viewer.api.plans.home()).plans.find((c) => c.id === p1.id)!;
    expect(card.faces?.filter((f) => f.pet.name === '')).toHaveLength(1);
    // Soi : son minimoa entier.
    expect((await guest.api.plans.get(p1.id)).seats.find((x) => !x.host)?.pet.name).toBe('Nino');
    // Page publique : personne n'est nommé.
    const code = db.plans.get(p1.id)!.shareCode!;
    const pub = (await fetch(`${w.baseUrl}/v1/public/plans/${code}`).then((r) => r.json())) as { pets: { name: string; outfit: object }[] };
    expect(pub.pets).toHaveLength(2);
    for (const pet of pub.pets) expect(pet).toMatchObject({ name: '', outfit: {} });
    // Vignette floue : ré-encodée, différente d'un plan à l'autre pour la même personne.
    const bytesOf = async (planId: string): Promise<Buffer> => {
      const seat = (await viewer.api.plans.get(planId)).seats.find((x) => !x.host)!;
      expect(seat.face).not.toBe('clear');
      const url = new URL(seat.avatarUrl!);
      const res = await fetch(`${w.baseUrl}${url.pathname}${url.search}`);
      expect(res.status).toBe(200);
      expect(res.headers.get('etag')).toMatch(/^"[A-Za-z0-9_-]{16}"$/);
      return Buffer.from(await res.arrayBuffer());
    };
    const a = await bytesOf(p1.id);
    const b = await bytesOf(p2.id);
    expect(a.equals(b)).toBe(false);
    expect(a.toString('latin1')).toContain('plan-blur:');
    // Image nette (Minimoa+, place confirmée : une seconde femme s'assoit) : ré-encodée aussi, jamais les octets envoyés.
    const third = await person('Maëlle', 'femme');
    expect(await third.api.plans.join(p1.id)).toMatchObject({ my: 'confirmed' });
    const plus = await person('Agathe', 'femme');
    db.profiles.set(plus.id, { ...db.profiles.get(plus.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    const clear = (await plus.api.plans.get(p1.id)).seats.find((x) => !x.host)!;
    expect(clear.face).toBe('clear');
    const u = new URL(clear.avatarUrl!);
    const bytes = Buffer.from(await (await fetch(`${w.baseUrl}${u.pathname}${u.search}`)).arrayBuffer());
    expect(bytes.equals(Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]))).toBe(false);
    expect(bytes.toString('latin1')).toContain('clear:');
  });

  it('route des visages : paramètres mal formés → introuvable, jamais 500 ; une personne suspendue ne voit rien', async () => {
    const host = await person('Nora', 'femme');
    const p = await pose(host.api, '20:15', 'Karaoké entre voisins');
    const viewer = await person('Eliott', 'homme');
    const url = new URL((await viewer.api.plans.get(p.id)).seats.find((x) => x.host)!.avatarUrl!);
    const get = (u: URL) => fetch(`${w.baseUrl}${u.pathname}${u.search}`).then((r) => r.status);
    expect(await get(url)).toBe(200);
    const bad: [string, string | null][] = [
      ['s', 'court'],
      ['s', `${url.searchParams.get('s')!.slice(0, 31)}!`],
      ['u', 'pas-un-uuid'],
      ['e', '12.5'],
      ['e', 'demain'],
      ['e', null],
      ['u', null],
    ];
    for (const [k, v] of bad) {
      const forged = new URL(url.toString());
      if (v === null) forged.searchParams.delete(k);
      else forged.searchParams.set(k, v);
      expect(await get(forged)).toBe(404);
    }
    const doubled = new URL(url.toString());
    doubled.searchParams.append('s', url.searchParams.get('s')!);
    expect(await get(doubled)).toBe(404);
    // Suspendue : plus rien, même avec une adresse encore valable.
    db.suspensions.set(viewer.id, { userId: viewer.id, since: w.clock.now().toISOString(), until: null, reason: 'test', byEmail: 'ops@minimoa.app' });
    w.app.get(AccountGate).invalidate(viewer.id);
    expect(await get(url)).toBe(404);
    db.suspensions.delete(viewer.id);
    w.app.get(AccountGate).invalidate(viewer.id);
  });

  it('route des visages, tablée partagée : seulement entre places actives, ou le plan terminé', async () => {
    const host = await person('Elsa', 'femme');
    const guest = await person('Jeanne', 'femme');
    const p = await pose(host.api, '21:15', 'Concert dans la cour');
    await guest.api.plans.join(p.id);
    const seen = await guest.api.plans.get(p.id);
    expect(seen.status).toBe('confirmed');
    const hostSeat = seen.seats.find((x) => x.host)!;
    expect(hostSeat.face).toBe('clear');
    const url = new URL(hostSeat.avatarUrl!);
    const fetchBytes = async () => {
      const res = await fetch(`${w.baseUrl}${url.pathname}${url.search}`);
      return { status: res.status, text: Buffer.from(await res.arrayBuffer()).toString('latin1') };
    };
    expect((await fetchBytes()).text).toContain('clear:');
    // Partie avant le plan : l'adresse déjà reçue ne donne plus que la vignette floue (le plan reste visible).
    await guest.api.plans.leave(p.id);
    const after = await fetchBytes();
    expect(after.status).toBe(200);
    expect(after.text).toContain('plan-blur:');
    expect(after.text).not.toContain('clear:');
  });

  it('revue I2 : une photo pas encore contrôlée n’est jamais nette, même pour Minimoa+', async () => {
    const host = await person('Jade', 'femme');
    db.profiles.set(host.id, { ...db.profiles.get(host.id)!, avatarCheckedAt: null });
    const p = await pose(host.api, '22:00', 'Dernier verre au comptoir');
    const plus = await person('Agathe', 'femme');
    db.profiles.set(plus.id, { ...db.profiles.get(plus.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    expect((await plus.api.plans.get(p.id)).seats.find((x) => x.host)?.face).not.toBe('clear');
  });

  it('D3. voisins inscrits : nombre réel, rien sous 5', async () => {
    const lone = await person('Lou', 'femme');
    const home = await lone.api.plans.home();
    // Le monde de test a déjà plusieurs inscrits à Paris (même position) : le nombre est réel, jamais gonflé.
    const inZone = [...db.profiles.keys()].length;
    if (home.neighbors !== null && home.neighbors !== undefined) expect(home.neighbors).toBeLessThanOrEqual(inZone);
    expect(home.neighbors === null || (home.neighbors ?? 0) >= 5).toBe(true);
  });

  it('D4. série sobre : la séance faite compte, la semaine lundi → dimanche', async () => {
    const p = await person('Zoé', 'femme');
    const s = await p.api.seance.get();
    expect(s.streak).toMatchObject({ current: 0, week: [false, false, false, false, false, false, false] });
    await p.api.seance.answer({ day: s.day, answers: s.questions.map((q) => ({ questionId: q.id, skipped: true })) });
    const after = await p.api.seance.get();
    expect(after.streak?.current).toBe(1);
    expect(after.streak?.week.filter(Boolean)).toHaveLength(1);
  });

  it('signaux de soin : un compte par jour (geste, tranche, « devance »)', async () => {
    const p = await person('Nina', 'femme');
    await p.api.pet.care('cuddle');
    const row = db.careDays.get(`${p.id}:${dayOf(w.clock.now())}`);
    expect(row).toMatchObject({ cuddle: 1, morning: 1, ahead: 0 });
  });

  it('A. « Tu es » à l’inscription : posé seulement par une build « Plans » ; depuis non_dit, le premier choix est libre', async () => {
    const old = await person('Hugo', 'homme', PLANS_BUILD - 1);
    expect(db.profiles.get(old.id)?.genderSetAt ?? null).toBeNull();
    const neuf = await person('Yanis', 'non_dit');
    expect(db.profiles.get(neuf.id)?.genderSetAt).toBeTruthy();
    await neuf.api.me.update({ gender: 'homme' });
    expect(db.profiles.get(neuf.id)?.gender).toBe('homme');
    expect(await errorCode(neuf.api.me.update({ gender: 'non_binaire' }))).toBe('conflict');
  });

  it('B. photo pas lue à l’envoi (IA indisponible) : le minuteur la rattrape au verdict ok', async () => {
    const check = w.app.get(PhotoCheck);
    const real = check.check.bind(check);
    check.check = async () => ({ kind: 'unchecked' });
    const p = await person('Clara', 'femme');
    expect(db.profiles.get(p.id)).toMatchObject({ selfieVerifiedAt: null });
    expect(db.profiles.get(p.id)?.selfiePendingPath).toBeTruthy();
    check.check = async () => ({ kind: 'ok' });
    const hour = new Date(w.clock.now());
    hour.setUTCMinutes(1);
    await w.app.get(ModerationJobs).runDue(hour);
    expect(db.profiles.get(p.id)?.selfieVerifiedAt).toBeTruthy();
    expect(db.profiles.get(p.id)?.selfiePendingPath ?? null).toBeNull();
    check.check = real;
  });
  it('V7-Verif : photo sans visage entier ou illisible → « Réessaie », effacée, la photo d’avant reste ; ancienne build : rien ne change', async () => {
    const check = w.app.get(PhotoCheck);
    const real = check.check.bind(check);
    const p = await person('Agnès', 'femme');
    const before = db.profiles.get(p.id)!.avatarPath;
    for (const verdict of [{ kind: 'noface' as const }, { kind: 'unreadable' as const }]) {
      let selfieAsked = false;
      check.check = async (_u, _p, _l, selfie) => ((selfieAsked = !!selfie), verdict);
      const ticket = await p.api.me.avatarTicket('image/jpeg');
      await upload(ticket.uploadUrl);
      expect(await errorCode(p.api.me.setAvatar(ticket.path))).toBe('selfie_retry');
      expect(selfieAsked).toBe(true);
      expect(db.profiles.get(p.id)!.avatarPath).toBe(before);
      expect(db.profiles.get(p.id)!.selfieVerifiedAt).toBeTruthy();
    }
    // Ancienne build : pas de contrôle du visage, une photo illisible reste acceptée comme avant.
    const old = await person('Basile', 'homme', 60);
    check.check = async (_u, _p, _l, selfie) => (selfie ? { kind: 'noface' } : { kind: 'unreadable' });
    const t2 = await old.api.me.avatarTicket('image/jpeg');
    await upload(t2.uploadUrl);
    await old.api.me.setAvatar(t2.path);
    expect(db.profiles.get(old.id)!.avatarPath).toBe(t2.path);
    check.check = real;
  });

  it('revue globale I1 : photo en attente rattrapée par le minuteur sans visage entier → retirée, jamais marquée contrôlée', async () => {
    const check = w.app.get(PhotoCheck);
    const real = check.check.bind(check);
    check.check = async () => ({ kind: 'unchecked' });
    const p = await person('Clémence', 'femme');
    const path = db.profiles.get(p.id)!.selfiePendingPath!;
    expect(path).toBeTruthy();
    check.check = async () => ({ kind: 'noface' });
    const hour = new Date(w.clock.now());
    hour.setUTCMinutes(1);
    await w.app.get(ModerationJobs).runDue(hour);
    expect(db.profiles.get(p.id)).toMatchObject({ avatarPath: null, avatarCheckedAt: null, selfieVerifiedAt: null, selfiePendingPath: null });
    expect(await w.app.get<Storage>(STORAGE).exists(path)).toBe(false);
    expect(db.reports.some((r) => r.targetUser === p.id)).toBe(false);
    check.check = real;
  });

  it('V7-Verif : la consigne de l’IA demande un visage entier (réponse NOFACE) pour une photo prise sur le moment', async () => {
    const asked: string[] = [];
    const ai = { complete: async (req: { system: string }) => (asked.push(req.system), { ok: true as const, text: 'NOFACE' }) };
    const images = { read512: async () => ({ base64: 'AA==', mediaType: 'image/jpeg' as const }) };
    const pc = new PhotoCheck(ai as never, images as never);
    expect(await pc.check('u', 'avatars/u/x.jpg', 'fr', true)).toEqual({ kind: 'noface' });
    expect(asked[0]).toContain('NOFACE');
    // Photo de profil d'une ancienne build : NOFACE n'est pas une réponse attendue, la photo passe (comme une réponse illisible).
    expect(await pc.check('u', 'avatars/u/x.jpg', 'fr', false)).toEqual({ kind: 'ok' });
    expect(asked[1]).not.toContain('NOFACE');
  });

  it('revue I3 : au lendemain, prénoms des places confirmées tant que l’écran est proposé (jusqu’au 7e jour, 10 h), puis plus rien', async () => {
    const host = await person('Maya', 'femme');
    const guest = await person('Lina', 'femme');
    const p = await pose(host.api, '21:45', 'Tisane et devinettes');
    await guest.api.plans.join(p.id);
    expect((await guest.api.plans.get(p.id)).status).toBe('confirmed');
    const jobs = w.app.get(PlanJobs);
    // Lendemain 11 h (Paris) : l'écran est proposé, avec le prénom de qui pose.
    const start = Date.parse(db.plans.get(p.id)!.startsAt);
    w.clock.advanceMinutes(Math.ceil((start - w.clock.now().getTime()) / 60_000) + 12 * 60);
    await jobs.runDue(w.clock.now());
    const during = await guest.api.plans.after(p.id);
    expect(during.open).toBe(true);
    expect(during.people.map((x) => x.displayName)).toEqual(['Maya']);
    // 7 jours plus tard, 10 h passées : l'écran n'est plus proposé, la liste disparaît.
    w.clock.advanceDays(7);
    const after = await guest.api.plans.after(p.id);
    expect(after.open).toBe(false);
    expect(after.people).toEqual([]);
    expect(JSON.stringify(after)).not.toContain(host.id);
  });
});


describe('Plans : lien né d’un bonjour mutuel', () => {
  it('bonjour d’un seul côté : rien ; bonjour rendu : un lien « rencontrés au plan », lisible des deux côtés', async () => {
    const w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    try {
      const db = w.app.get<MemoryDb>(MEMORY_DB);
      const place = randomUUID();
      await w.app.get<PlacesRepository>(PLACES).add({
        id: place, zoneId: 'paris-3', city: 'paris', name: 'Le Petit Zinc', kind: 'bar', street: 'rue de Bretagne', lat: 48.8632, lng: 2.3622,
        cell: cellOf({ lat: 48.8632, lng: 2.3622 }), timezone: 'Europe/Paris', source: 'team', sourceRef: null, status: 'listed', reviewedAt: null, reviewedBy: null,
        createdAt: w.clock.now().toISOString(),
      });
      const mk = async (name: string) => {
        const id = randomUUID();
        const api = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
        await api.me.onboard(onboardBody({ displayName: name, gender: 'femme', tastes: TASTES }));
        const ticket = await api.me.avatarTicket('image/jpeg');
        await upload(ticket.uploadUrl);
        await api.me.setAvatar(ticket.path);
        return { id, api };
      };
      const host = await mk('Maya');
      const guest = await mk('Lina');
      const p = await host.api.plans.pose({ title: 'Tisane et devinettes', day: 'tonight', time: '21:45', placeId: place, capacity: 6 });
      await guest.api.plans.join(p.id);
      const start = Date.parse(db.plans.get(p.id)!.startsAt);
      w.clock.advanceMinutes(Math.ceil((start - w.clock.now().getTime()) / 60_000) + 12 * 60);
      const linksBefore = db.links.size;
      const token = `ExponentPushToken[lina-${guest.id.slice(0, 6)}]`;
      await guest.api.notifications.registerDevice({ token, platform: 'ios', timeZone: 'Europe/Paris' });
      const one = await guest.api.plans.answerAfter(p.id, { hellos: [host.id] });
      expect(one.people[0]).toMatchObject({ helloSent: true });
      expect(one.people[0]?.linkId).toBeUndefined();
      expect(db.links.size).toBe(linksBefore);
      const both = await host.api.plans.answerAfter(p.id, { hellos: [guest.id] });
      const linkId = both.people[0]?.linkId;
      expect(linkId).toBeTruthy();
      expect(db.links.get(linkId!)?.originPlanId).toBe(p.id);
      expect((await guest.api.plans.after(p.id)).people[0]?.linkId).toBe(linkId);
      const seen = (await guest.api.links.list()).find((l) => l.id === linkId);
      expect(seen?.originPlan).toEqual({ planId: p.id, localDay: db.plans.get(p.id)!.localDay });
      // Idempotent : un second bonjour ne crée rien de plus.
      await host.api.plans.answerAfter(p.id, { hellos: [guest.id] });
      expect(db.links.size).toBe(linksBefore + 1);
      // Qui a dit bonjour en premier est prévenu (« … t’a dit bonjour aussi »).
      const pushes = w.app.get<MemoryPusher>(PUSHER).outbox.filter((m) => m.to === token);
      expect(pushes.map((m) => m.title)).toContain('Maya t’a dit bonjour aussi');
    } finally {
      await w.close();
    }
  });
});

describe('Plans de démo (local, mémoire, BLOWY_DEMO=1)', () => {
  it('des lieux listés de Paris 3e et des plans de ce soir', async () => {
    const w = await startWorld({ BLOWY_DEMO: '1' });
    try {
      const db = w.app.get<MemoryDb>(MEMORY_DB);
      expect([...db.planPlaces.values()].filter((p) => p.zoneId === 'paris-3' && p.status === 'listed').length).toBeGreaterThanOrEqual(8);
      expect([...db.plans.values()].filter((p) => p.status === 'open' || p.status === 'confirmed').length).toBeGreaterThanOrEqual(3);
    } finally {
      await w.close();
    }
  });
});
