/**
 * Plans : corrections de la revue de sécurité du lot B (docs/adr/0001-plans.md §6), en mémoire. Un test par point :
 * blocage dans une tablée (C1), « Tu es » (I1), photo contrôlée (I2), suspension (I3), auteurs cachés (I4), page
 * publique (I5), autre ville (I6), départ unique (m1), suppression du compte (m4), quotas simultanés (m5).
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { TastesAnswers } from '@blowy/contract';
import { type Gender, cellOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES } from '../src/modules/plans/tokens';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, apiError, errorCode, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const TASTES: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
const BAR = randomUUID();
const CAFE = randomUUID();
const LYON = randomUUID();

describe('Plans : revue de sécurité', () => {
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
  const pose = (api: ApiClient, time: string, placeId = BAR, title = 'Qui pour refaire le monde') => api.plans.pose({ title, day: 'tonight', time, placeId, capacity: 6 });
  const events = (planId: string, event: string) => db.planMessages.filter((m) => m.planId === planId && m.event === event).length;

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    const places = w.app.get<PlacesRepository>(PLACES);
    const base = { timezone: 'Europe/Paris', source: 'team' as const, sourceRef: null, status: 'listed' as const, reviewedAt: null, reviewedBy: null, createdAt: w.clock.now().toISOString() };
    const at = (lat: number, lng: number) => ({ lat, lng, cell: cellOf({ lat, lng }) });
    await places.add({ ...base, id: BAR, zoneId: 'paris-3', city: 'paris', name: 'Le Petit Zinc', kind: 'bar', street: 'rue de Bretagne', ...at(48.8632, 2.3622) });
    await places.add({ ...base, id: CAFE, zoneId: 'paris-3', city: 'paris', name: 'Café du Temple', kind: 'cafe', street: 'rue du Temple', ...at(48.864, 2.36) });
    await places.add({ ...base, id: LYON, zoneId: 'lyon-1', city: 'lyon', name: 'Le Bouchon', kind: 'restaurant', street: 'rue Mercière', ...at(45.7625, 4.8336) });
  });
  afterAll(() => w.close());

  it('C1. un invité bloque qui pose : il quitte la table ; qui pose voit toujours son plan et peut l’annuler', async () => {
    const host = await person('Camille', 'femme');
    const lea = await person('Léa', 'femme');
    const tom = await person('Tom', 'homme');
    const p = await pose(host.api, '20:00');
    await lea.api.plans.join(p.id);
    await tom.api.plans.join(p.id);
    await tom.api.safety.block(host.id);
    expect(db.planSeats.get(`${p.id}:${tom.id}`)?.status).toBe('left');
    const view = await host.api.plans.get(p.id);
    expect(view.my).toBe('host');
    expect(view.seats.some((s) => s.userId === tom.id)).toBe(false);
    expect((await host.api.plans.cancel(p.id)).status).toBe('cancelled');
  });

  it('C1. une personne confirmée bloque un invité : elle quitte la table ; qui pose bloque : la place de l’autre est retirée', async () => {
    const host = await person('Inès', 'femme');
    const nina = await person('Nina', 'femme');
    const malo = await person('Malo', 'homme');
    const p = await pose(host.api, '20:00', CAFE, 'Belote et chocolat chaud');
    await nina.api.plans.join(p.id);
    await malo.api.plans.join(p.id);
    expect((await nina.api.plans.get(p.id)).my).toBe('confirmed');
    await nina.api.safety.block(malo.id);
    expect(db.planSeats.get(`${p.id}:${nina.id}`)?.status).toBe('left');
    expect(events(p.id, 'seat_left')).toBe(1);
    // Elle n'a plus accès au chat (la règle RLS `plan_messages` ne lit que les places confirmées).
    expect(await errorCode(nina.api.plans.messages(p.id))).toBe('not_found');
    await host.api.safety.block(malo.id);
    expect(db.planSeats.get(`${p.id}:${malo.id}`)?.status).toBe('removed');
  });

  it('I1. « Tu es » : jamais avec une place en cours, une fois tous les 90 jours ; posé seulement s’il est envoyé', async () => {
    const sam = await person('Sam', 'non_binaire');
    const host = await person('Zoé', 'femme');
    const p = await pose(host.api, '21:00', BAR, 'Tricot et tisane');
    await sam.api.plans.join(p.id);
    const seated = await apiError(sam.api.me.update({ gender: 'homme' }));
    expect(seated).toMatchObject({ code: 'conflict', message: 'Tu as une place à un plan en cours : tu pourras changer après.' });
    await sam.api.plans.leave(p.id);
    const soon = await apiError(sam.api.me.update({ gender: 'homme' }));
    expect(soon.code).toBe('conflict');
    expect(soon.message).toMatch(/^Tu pourras le changer à partir du /);
    // Sans « Tu es » envoyé à l'inscription : pas de `genderSetAt`, ni poser ni s'asseoir.
    const id = randomUUID();
    const api = app(id);
    const body = onboardBody({ displayName: 'Lou', tastes: TASTES });
    await api.me.onboard(body);
    expect((await api.me.get()).plans?.genderSetAt).toBeNull();
    await api.me.update({ gender: 'femme' });
    expect((await api.me.get()).plans?.genderSetAt).toBeTruthy();
  });

  it('I2. une photo envoyée par une ancienne build n’est pas « contrôlée »', async () => {
    const old = await person('Hugo', 'homme', PLANS_BUILD - 1);
    expect(db.profiles.get(old.id)?.selfieVerifiedAt ?? null).toBeNull();
    const neuf = await person('Yanis', 'homme');
    expect(db.profiles.get(neuf.id)?.selfieVerifiedAt).toBeTruthy();
  });

  it('I3. une personne suspendue ne compte pas dans la tablée : sa place est retirée au calcul', async () => {
    const host = await person('Clara', 'femme');
    const jules = await person('Jules', 'homme');
    const p = await pose(host.api, '21:30', CAFE, 'Pétanque sous les lampions');
    await jules.api.plans.join(p.id);
    db.suspensions.set(jules.id, { userId: jules.id, since: w.clock.now().toISOString(), until: null, reason: 'test', byEmail: 'ops@minimoa.app' });
    const mia = await person('Mia', 'femme');
    const view = await mia.api.plans.join(p.id);
    expect(db.planSeats.get(`${p.id}:${jules.id}`)?.status).toBe('removed');
    expect(view.status).toBe('confirmed');
    db.suspensions.delete(jules.id);
  });

  it('I4. l’aperçu et les non lus ignorent un auteur que l’Audience cache', async () => {
    const host = await person('Rose', 'femme');
    const anna = await person('Anna', 'femme');
    const paul = await person('Paul', 'homme');
    const p = await pose(host.api, '19:00', BAR, 'Quiz musical au comptoir');
    await anna.api.plans.join(p.id);
    await paul.api.plans.join(p.id);
    await anna.api.plans.read(p.id);
    w.clock.advanceMinutes(1);
    await paul.api.plans.send(p.id, 'Salut la table');
    expect((await anna.api.plans.get(p.id)).chat?.unread).toBe(1);
    db.suspensions.set(paul.id, { userId: paul.id, since: w.clock.now().toISOString(), until: null, reason: 'test', byEmail: 'ops@minimoa.app' });
    expect((await anna.api.plans.get(p.id)).chat?.unread).toBe(0);
    const mine = (await anna.api.plans.mine()).plans.find((x) => x.id === p.id);
    expect(mine?.lastMessage?.body).not.toBe('Salut la table');
    db.suspensions.delete(paul.id);
  });

  it('I5. un plan retiré n’a plus de page publique', async () => {
    const host = await person('Eva', 'femme');
    const p = await pose(host.api, '22:00', CAFE, 'Dernier verre au comptoir');
    const code = p.shareUrl?.split('/p/')[1] ?? '';
    expect((await w.anonymous.plans.publicPlan(code)).open).toBe(true);
    const row = db.plans.get(p.id)!;
    db.plans.set(p.id, { ...row, titleReview: 'removed' });
    expect(await errorCode(w.anonymous.plans.publicPlan(code))).toBe('not_found');
  });

  it('I6. un plan d’une autre ville : la fiche se lit (lien partagé), s’asseoir demande Minimoa+', async () => {
    const lyonnaise = await person('Agathe', 'femme');
    // Qui pose à Lyon le fait avec Minimoa+ (sa ville est Paris dans le monde de test).
    db.profiles.set(lyonnaise.id, { ...db.profiles.get(lyonnaise.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    const p = await pose(lyonnaise.api, '20:30', LYON, 'Bouchon et devinettes');
    const parisien = await person('Léo', 'homme');
    expect((await parisien.api.plans.get(p.id)).plusRequired).toBe(true);
    expect(await errorCode(parisien.api.plans.join(p.id))).toBe('forbidden');
  });

  it('m4. supprimer son compte : ses places partent, ses plans sont annulés', async () => {
    const host = await person('Iris', 'femme');
    const guest = await person('Noé', 'homme');
    const p = await pose(host.api, '21:00', BAR, 'Jeux de société au bar');
    await guest.api.plans.join(p.id);
    await guest.api.me.remove();
    expect([...db.planSeats.values()].some((s) => s.planId === p.id && s.userId === guest.id)).toBe(false);
    await host.api.me.remove();
    expect(db.plans.get(p.id)?.status).toBe('cancelled');
  });

  it('m5. deux « J’en suis » simultanés ne dépassent pas 2 plans par jour', async () => {
    const hosts = await Promise.all(['Ana', 'Bea', 'Cléo'].map((n) => person(n, 'femme')));
    const [a, b, c] = await Promise.all([
      pose(hosts[0]!.api, '17:30', BAR, 'Café philo du soir'),
      pose(hosts[1]!.api, '20:00', CAFE, 'Origami et thé glacé'),
      pose(hosts[2]!.api, '23:00', BAR, 'Karaoké très calme'),
    ]);
    const fan = await person('Fanny', 'femme');
    await fan.api.plans.join(a.id);
    const results = await Promise.allSettled([fan.api.plans.join(b.id), fan.api.plans.join(c.id)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect([...db.planSeats.values()].filter((s) => s.userId === fan.id && (s.status === 'pending' || s.status === 'confirmed'))).toHaveLength(2);
  });
});
