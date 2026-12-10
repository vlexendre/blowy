/**
 * Plans, lot 1 (docs/adr/0001-plans.md §4 et §14), en mémoire : la soirée type (poser, s'asseoir, confirmation, chat,
 * fin, lendemain, effacement), les cinq cas de sécurité, les gardes (photo, profil, titre, quotas, places), la page
 * publique, et ce que voient les anciennes builds (rien de neuf).
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { PlanDetail, TastesAnswers } from '@blowy/contract';
import { type Gender, cellOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PlanJobs } from '../src/modules/plans/application/plan.jobs';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES } from '../src/modules/plans/tokens';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, apiError, errorCode, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const TASTES: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
/** Lieux de la liste, Paris 3e (près de la République). */
const BAR = randomUUID();
const PARC = randomUUID();
const DRAFT = randomUUID();

describe('Plans', () => {
  let w: TestWorld;
  let db: MemoryDb;
  const app = (id: string, build: number | null = PLANS_BUILD): ApiClient =>
    createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, ...(build === null ? {} : { getClientInfo: () => ({ platform: 'ios' as const, build }) }) });

  /** Une personne prête pour les plans : « Tu es », les 5 questions, la photo contrôlée. */
  const person = async (name: string, gender: Gender, opts: { photo?: boolean; tastes?: boolean } = {}) => {
    const id = randomUUID();
    const api = app(id);
    await api.me.onboard(onboardBody({ displayName: name, gender, ...(opts.tastes === false ? {} : { tastes: TASTES }) }));
    if (opts.photo !== false) {
      const ticket = await api.me.avatarTicket('image/jpeg');
      await upload(ticket.uploadUrl);
      await api.me.setAvatar(ticket.path);
    }
    return { id, api, name };
  };
  const pose = (api: ApiClient, over: Partial<Parameters<ApiClient['plans']['pose']>[0]> = {}) =>
    api.plans.pose({ title: 'Qui pour refaire le monde (budget : 1 verre)', day: 'tonight', time: '20:30', placeId: BAR, capacity: 4, ...over });
  const tick = () => w.app.get(PlanJobs).runDue(w.clock.now());

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    const places = w.app.get<PlacesRepository>(PLACES);
    const base = { zoneId: 'paris-3', city: 'paris' as const, timezone: 'Europe/Paris', source: 'team' as const, sourceRef: null, reviewedAt: null, reviewedBy: null, createdAt: w.clock.now().toISOString() };
    const at = (lat: number, lng: number) => ({ lat, lng, cell: cellOf({ lat, lng }) });
    await places.add({ ...base, id: BAR, name: 'Le Petit Zinc', kind: 'bar', street: 'rue de Bretagne', ...at(48.8632, 2.3622), status: 'listed' });
    await places.add({ ...base, id: PARC, name: 'Square du Temple', kind: 'parc', street: 'rue de Bretagne', ...at(48.8645, 2.3605), status: 'listed' });
    await places.add({ ...base, id: DRAFT, name: 'Bar pas relu', kind: 'bar', street: null, ...at(48.864, 2.362), status: 'draft' });
  });
  afterAll(() => w.close());

  it('Me.plans : ce qu’il faut pour entrer, seulement pour les builds « Plans »', async () => {
    const camille = await person('Camille', 'femme');
    const me = await camille.api.me.get();
    expect(me.plans).toMatchObject({ tastesDone: true, limits: { posePer: 'week', canPose: true, poseNextOn: null, seatsPerPlanDay: 2 } });
    expect(me.plans?.photoVerifiedAt).toBeTruthy();
    expect(me.plans?.genderSetAt).toBeTruthy();
    // Ancienne build : aucune forme nouvelle, et les routes des plans n'existent pas pour elle.
    const old = app(camille.id, PLANS_BUILD - 1);
    expect((await old.me.get()).plans).toBeUndefined();
    expect(await errorCode(old.plans.home())).toBe('not_found');
    expect(await errorCode(old.seance.get())).toBe('not_found');
  });

  it('les gardes : photo, profil, titre (vraie raison), lieu, heure', async () => {
    const sansPhoto = await person('Inès', 'femme', { photo: false });
    expect(await errorCode(pose(sansPhoto.api))).toBe('photo_required');
    const sansGouts = await person('Malo', 'homme', { tastes: false });
    expect(await errorCode(pose(sansGouts.api))).toBe('profile_incomplete');
    const t = await sansGouts.api.plans.tastes();
    expect(t.questions).toHaveLength(5);
    expect(t.done).toBe(false);
    const done = await sansGouts.api.plans.answerTastes({ answers: Object.entries(TASTES).map(([questionId, choice]) => ({ questionId, choice })) });
    expect(done.done).toBe(true);
    expect(done.summary).toHaveLength(5);

    const nina = await person('Nina', 'femme');
    const refused = await apiError(pose(nina.api, { title: 'Apéro chez moi ce soir' }));
    expect(refused.code).toBe('title_refused');
    expect(refused.message).toBe('Un plan se passe dans un lieu public, jamais chez quelqu’un.');
    expect(refused.message).not.toContain('chez moi');
    expect(await errorCode(pose(nina.api, { placeId: DRAFT }))).toBe('place_unlisted');
    expect(await errorCode(pose(nina.api, { time: '11:30' }))).toBe('plan_too_late');
    // Rien n'a été écrit : le quota est intact.
    expect((await nina.api.me.get()).plans?.limits.canPose).toBe(true);
  });

  it('la soirée type : poser, s’asseoir, la tablée se confirme, chat, fin, lendemain, effacement', async () => {
    const camille = await person('Camille', 'femme');
    const tom = await person('Tom', 'homme');
    const lea = await person('Léa', 'femme');

    const posed = await pose(camille.api);
    expect(posed).toMatchObject({ status: 'open', my: 'host', capacity: 4, seatsTaken: 1, womenOnly: false });
    expect(posed.venue).toMatchObject({ name: 'Le Petit Zinc', street: 'rue de Bretagne' });
    expect(posed.tour).toEqual({ shown: 0, joined: 0 });
    expect(posed.shareUrl).toMatch(/\/p\/[A-Za-z0-9]{6,16}$/);
    expect(await errorCode(pose(camille.api, { time: '21:30' }))).toBe('plan_limit');

    // Tom le voit au Quartier : type de lieu et bande, épingle décalée, jamais le lieu.
    const home = await tom.api.plans.home();
    const card = home.plans.find((p) => p.id === posed.id);
    expect(card).toMatchObject({ title: posed.title, moment: 'tonight', place: { kind: 'bar' } });
    expect(card?.spot).not.toEqual({ latitude: 48.8632, longitude: 2.3622 });
    expect(home.counts.tonight).toBeGreaterThanOrEqual(1);
    expect(home.city).toBe('paris');
    const seen = await tom.api.plans.get(posed.id);
    expect(seen.my).toBe('none');
    expect(seen.venue).toBeNull();
    expect(seen.seats.find((s) => s.host)?.displayName).toBe('Camille');
    expect(seen.seats.find((s) => s.host)?.userId).toBeNull();
    expect(seen.tour).toBeNull();
    expect((await camille.api.plans.get(posed.id)).tour?.shown).toBe(1);

    // Tom s'assoit : une femme seule face à un homme, rien n'est confirmé ; sa place attend (sans raison donnée).
    const tomSeat = await tom.api.plans.join(posed.id);
    expect(tomSeat).toMatchObject({ status: 'open', my: 'pending', seatsTaken: 2, venue: null, chat: null });
    expect(JSON.stringify(tomSeat)).not.toMatch(/femme|homme|gender/);
    expect(await tom.api.plans.join(posed.id)).toMatchObject({ my: 'pending', seatsTaken: 2 }); // idempotent
    expect(await errorCode(tom.api.plans.messages(posed.id))).toBe('forbidden');

    // Léa s'assoit : deux personnes protégées, la tablée de 3 est confirmée pour tout le monde.
    const leaSeat = await lea.api.plans.join(posed.id);
    expect(leaSeat).toMatchObject({ status: 'confirmed', my: 'confirmed', seatsTaken: 3 });
    expect(leaSeat.venue?.name).toBe('Le Petit Zinc');
    expect(leaSeat.seats.filter((s) => !s.me).every((s) => s.userId !== null && s.displayName !== null)).toBe(true);
    const tomNow = await tom.api.plans.get(posed.id);
    expect(tomNow.my).toBe('confirmed');
    expect(tomNow.chat?.unread).toBeGreaterThanOrEqual(1);

    // Le chat : l'événement de confirmation et la question du minimoa, puis les messages.
    const first = await tom.api.plans.messages(posed.id);
    expect(first.closed).toBe(false);
    expect(first.messages.map((m) => m.author)).toEqual(expect.arrayContaining(['system', 'pet']));
    const clientId = randomUUID();
    w.clock.advanceMinutes(1);
    const sent = await tom.api.plans.send(posed.id, 'Je serai en pull jaune.', clientId);
    expect(await tom.api.plans.send(posed.id, 'Je serai en pull jaune.', clientId)).toEqual(sent); // idempotent
    expect(sent).toMatchObject({ author: 'me', body: 'Je serai en pull jaune.', clientId });
    const leaView = await lea.api.plans.messages(posed.id);
    expect(leaView.messages[0]).toMatchObject({ author: 'other', authorName: 'Tom', body: 'Je serai en pull jaune.' });
    expect((await lea.api.plans.mine()).plans.find((p) => p.id === posed.id)).toMatchObject({ my: 'confirmed', lastMessage: { authorName: 'Tom' } });
    await lea.api.plans.read(posed.id);
    expect((await lea.api.plans.get(posed.id)).chat?.unread).toBe(0);

    // Une 5e personne de trop : capacité 4 avec Malo (homme) en plus, puis plein.
    const malo = await person('Malo', 'homme');
    await malo.api.plans.join(posed.id);
    const sixth = await person('Hugo', 'homme');
    expect(await errorCode(sixth.api.plans.join(posed.id))).toBe('plan_full');

    // Avant le lendemain : pas de « C’était comment ? » ouvert.
    expect((await lea.api.plans.after(posed.id)).open).toBe(false);

    // 20 h 30 + 3 h : le plan est fini ; le lendemain 10 h, la feuille s'ouvre.
    w.clock.advanceMinutes(13 * 60 - 1); // minuit à Paris : 3 h 30 après le début
    await tick();
    expect((await lea.api.plans.get(posed.id)).status).toBe('ended');
    w.clock.advanceHours(10); // lendemain 10 h 30 Paris
    await tick();
    const after = await lea.api.plans.after(posed.id);
    expect(after.open).toBe(true);
    expect(after.people.map((p) => p.displayName).sort()).toEqual(['Camille', 'Malo', 'Tom']);
    const answered = await lea.api.plans.answerAfter(posed.id, { feeling: 'super', hellos: [tom.id] });
    expect(answered.feeling).toBe('super');
    expect(answered.people.find((p) => p.userId === tom.id)?.helloSent).toBe(true);
    // Tom ne voit jamais le bonjour reçu, seulement les siens.
    expect((await tom.api.plans.after(posed.id)).people.find((p) => p.userId === lea.id)?.helloSent).toBe(false);
    await tom.api.plans.answerAfter(posed.id, { feeling: 'sympa' });

    // Lendemain midi : les messages sont supprimés (pas masqués), le plan a eu lieu.
    w.clock.advanceHours(2);
    await tick();
    const erased = await lea.api.plans.messages(posed.id);
    expect(erased).toMatchObject({ messages: [], closed: true });
    expect(db.planMessages.filter((m) => m.planId === posed.id)).toHaveLength(0);
    expect(db.plans.get(posed.id)?.tookPlace).toBe(true);
    expect(await errorCode(tom.api.plans.send(posed.id, 'Encore là ?'))).toBe('plan_chat_closed');
  });

  describe('sécurité', () => {
    let camille: Awaited<ReturnType<typeof person>>;
    let plan: PlanDetail;
    beforeAll(async () => {
      camille = await person('Camille', 'femme');
      plan = await pose(camille.api, { title: 'Belote et chocolat chaud', time: '21:00', placeId: PARC, capacity: 6 });
    });

    it('1. une personne protégée seule ne se retrouve jamais confirmée face à des hommes', async () => {
      // Lieu ouvert le soir : il faut 3 personnes ; Camille et deux hommes : rien n'est confirmé.
      const a = await person('Yanis', 'homme');
      const b = await person('Jules', 'homme');
      await a.api.plans.join(plan.id);
      const seat = await b.api.plans.join(plan.id);
      expect(seat).toMatchObject({ status: 'open', my: 'pending' });
      expect(seat.venue).toBeNull();
      expect((await camille.api.plans.get(plan.id)).status).toBe('open');
    });

    it('2. « Entre filles » : posé et vu seulement par les femmes et les personnes non binaires', async () => {
      const ines = await person('Inès', 'femme');
      const yann = await person('Yann', 'homme');
      expect(await errorCode(pose(yann.api, { womenOnly: true, time: '21:00' }))).toBe('forbidden');
      const filles = await pose(ines.api, { womenOnly: true, title: 'Tricot et tisane', time: '20:00' });
      expect((await yann.api.plans.home()).plans.some((p) => p.id === filles.id)).toBe(false);
      expect(await errorCode(yann.api.plans.get(filles.id))).toBe('not_found');
      expect(await errorCode(yann.api.plans.join(filles.id))).toBe('not_found');
      const sam = await person('Sam', 'non_binaire');
      expect((await sam.api.plans.get(filles.id)).womenOnly).toBe(true);
    });

    it('3. un blocage avec qui pose ou une personne assise : le plan n’existe pas', async () => {
      const bloqueur = await person('Paul', 'homme');
      await bloqueur.api.safety.block(camille.id);
      expect(await errorCode(bloqueur.api.plans.get(plan.id))).toBe('not_found');
      expect((await bloqueur.api.plans.home()).plans.some((p) => p.id === plan.id)).toBe(false);
      // Blocage avec une personne assise (pas qui pose) : « plus jamais à la même table ».
      const assis = (await camille.api.plans.get(plan.id)).seats.find((s) => !s.host);
      expect(assis).toBeDefined();
      const autre = await person('Lou', 'femme');
      const yanisId = [...db.planSeats.values()].find((s) => s.planId === plan.id && s.role === 'guest')!.userId;
      await autre.api.safety.block(yanisId);
      expect(await errorCode(autre.api.plans.join(plan.id))).toBe('not_found');
    });

    it('4. avant confirmation : ni lieu, ni prénom d’autrui (sauf qui pose), visages flous, aucun genre', async () => {
      const curieux = await person('Noé', 'homme');
      const d = await curieux.api.plans.get(plan.id);
      expect(d.venue).toBeNull();
      expect(d.seats.filter((s) => !s.host).every((s) => s.displayName === null && s.userId === null)).toBe(true);
      expect(d.seats.every((s) => s.face !== 'clear')).toBe(true);
      expect(JSON.stringify(d)).not.toMatch(/femme|homme|non_binaire|gender|Square du Temple/);
      // La page publique : ni visage, ni prénom, ni lieu.
      const code = d.shareUrl?.split('/p/')[1] ?? '';
      const pub = await w.anonymous.plans.publicPlan(code);
      // Titre pas encore relu par l'équipe : un titre neutre (un titre libre peut contenir un prénom, une adresse).
      expect(pub).toMatchObject({ title: 'Un plan au parc', kind: 'parc', open: true, capacity: 6 });
      expect(JSON.stringify(pub)).not.toMatch(/Camille|Square du Temple|avatar/);
      expect(JSON.stringify(pub)).not.toContain(plan.title);
      // Relu (« C’est bon ») : le vrai titre.
      const reviewed = db.plans.get(plan.id)!;
      db.plans.set(plan.id, { ...reviewed, titleReview: 'ok' });
      expect((await w.anonymous.plans.publicPlan(code)).title).toBe(plan.title);
      db.plans.set(plan.id, reviewed);
    });

    it('5. une personne suspendue perd sa place, la tablée est recalculée', async () => {
      const seat = [...db.planSeats.values()].find((s) => s.planId === plan.id && s.role === 'guest' && s.status === 'pending')!;
      db.suspensions.set(seat.userId, { userId: seat.userId, since: w.clock.now().toISOString(), until: null, reason: 'test', byEmail: 'ops@minimoa.app' });
      await tick();
      expect(db.planSeats.get(`${plan.id}:${seat.userId}`)?.status).toBe('removed');
      const view = await camille.api.plans.get(plan.id);
      expect(view.seats.some((s) => s.userId === seat.userId)).toBe(false);
    });
  });

  it('se retirer, annuler ; un plan non confirmé expire 60 min avant et ne consomme pas le quota', async () => {
    // Jeudi midi (la soirée type a avancé l'horloge) : un plan à 22 h.
    const zoe = await person('Zoé', 'femme');
    const max = await person('Max', 'homme');
    const p = await pose(zoe.api, { title: 'Pétanque sous les lampions', placeId: PARC, time: '22:00' });
    await max.api.plans.join(p.id);
    expect((await max.api.plans.leave(p.id)).my).toBe('none');
    expect((await max.api.plans.leave(p.id)).my).toBe('none'); // idempotent
    expect(await errorCode(max.api.plans.cancel(p.id))).toBe('forbidden');
    expect(await errorCode(zoe.api.plans.leave(p.id))).toBe('forbidden');
    // 21 h 05 : à moins de 60 min, le plan non confirmé est retiré ; il ne compte pas dans le quota.
    w.clock.advanceMinutes(9 * 60 + 5);
    await tick();
    expect(db.plans.get(p.id)?.status).toBe('expired');
    const again = await pose(zoe.api, { title: 'Dernier verre au comptoir', time: '23:00' });
    expect(again.status).toBe('open');
    // Annulé sans invité : ne compte pas non plus.
    expect((await zoe.api.plans.cancel(again.id)).status).toBe('cancelled');
    expect((await zoe.api.me.get()).plans?.limits.canPose).toBe(true);
  });
});
