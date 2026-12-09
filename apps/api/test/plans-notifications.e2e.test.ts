/**
 * Notifications des plans (ADR 0001 §10), en mémoire : confirmé, quelqu'un s'assoit, n'aura pas lieu, chat du plan,
 * lendemain. Builds « Plans » seulement (appareil noté à l'enregistrement), réglages « Tes plans » et « Le chat du
 * plan », jamais de prénom ni de lieu dans le texte, rien vers qui vient d'agir.
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { TastesAnswers } from '@blowy/contract';
import { type Gender, cellOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { MemoryPusher } from '../src/integrations/push/memory-pusher';
import { PUSHER } from '../src/integrations/push/pusher';
import { PlanJobs } from '../src/modules/plans/application/plan.jobs';
import { PlanFeaturedJobs } from '../src/modules/plans/application/plan-featured.jobs';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES } from '../src/modules/plans/tokens';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const OLD_BUILD = 60;
const TASTES: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
const BAR = randomUUID();
const BAR_NAME = 'Le Petit Zinc';

describe('Plans : notifications', () => {
  let w: TestWorld;
  let db: MemoryDb;
  let pusher: MemoryPusher;
  const app = (id: string, build = PLANS_BUILD): ApiClient => createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build }) });
  const person = async (name: string, gender: Gender) => {
    const id = randomUUID();
    const api = app(id);
    await api.me.onboard(onboardBody({ displayName: name, gender, tastes: TASTES }));
    const ticket = await api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await api.me.setAvatar(ticket.path);
    const token = `ExponentPushToken[${name}-${id.slice(0, 6)}]`;
    await api.notifications.registerDevice({ token, platform: 'ios', timeZone: 'Europe/Paris' });
    return { id, api, token, name };
  };
  const sentTo = (token: string) => pusher.outbox.filter((m) => m.to === token);
  const planPushes = (token: string) => sentTo(token).filter((m) => (m.data as { planTopic?: string }).planTopic);
  const pose = (api: ApiClient, time: string, title: string) => api.plans.pose({ title, day: 'tonight', time, placeId: BAR, capacity: 6 });

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    pusher = w.app.get<MemoryPusher>(PUSHER);
    await w.app.get<PlacesRepository>(PLACES).add({
      id: BAR, zoneId: 'paris-3', city: 'paris', name: BAR_NAME, kind: 'bar', street: 'rue de Bretagne', lat: 48.8632, lng: 2.3622,
      cell: cellOf({ lat: 48.8632, lng: 2.3622 }), timezone: 'Europe/Paris', source: 'team', sourceRef: null, status: 'listed', reviewedAt: null, reviewedBy: null,
      createdAt: w.clock.now().toISOString(),
    });
  });
  afterAll(() => w.close());

  it('confirmé : qui pose est prévenu, pas qui vient de s’asseoir ; type caché aux anciens builds, ni prénom ni lieu', async () => {
    const host = await person('Maya', 'femme');
    const guest = await person('Lina', 'femme');
    const p = await pose(host.api, '20:00', 'Tisane et devinettes');
    await guest.api.plans.join(p.id);
    const [push] = planPushes(host.token);
    expect(push).toMatchObject({
      title: 'C’est confirmé',
      data: { kind: 'minimoa_news', planTopic: 'plan_confirmed', planId: p.id, url: `blowy://plan/${p.id}` },
      categoryId: 'minimoa_mute_plan',
    });
    expect(`${push?.title} ${push?.body}`).not.toMatch(/Lina|Maya|Petit Zinc/);
    expect(planPushes(guest.token)).toHaveLength(0);
  });

  it('quelqu’un s’assoit (tablée pas encore confirmée) : « Quelqu’un s’assoit à ta table » pour qui pose', async () => {
    const host = await person('Rose', 'femme');
    const guest = await person('Hugo', 'homme');
    const p = await pose(host.api, '20:30', 'Pétanque sous les lampions');
    await guest.api.plans.join(p.id);
    expect(planPushes(host.token).map((m) => m.title)).toEqual(['Quelqu’un s’assoit à ta table']);
    expect(planPushes(host.token)[0]?.data).toMatchObject({ planTopic: 'plan_joined', url: `blowy://plan/${p.id}` });
  });

  it('chat du plan : les autres places confirmées, pas l’auteur ni qui a le chat ouvert', async () => {
    const host = await person('Iris', 'femme');
    const guest = await person('Noa', 'femme');
    const third = await person('Zoé', 'femme');
    const p = await pose(host.api, '21:00', 'Jeux de société au bar');
    await guest.api.plans.join(p.id);
    await third.api.plans.join(p.id);
    await third.api.notifications.presence({ foreground: true, planId: p.id });
    const before = { guest: planPushes(guest.token).length, third: planPushes(third.token).length, host: planPushes(host.token).length };
    await host.api.plans.send(p.id, 'On se retrouve devant ?');
    const toGuest = planPushes(guest.token).slice(before.guest);
    expect(toGuest).toHaveLength(1);
    expect(toGuest[0]).toMatchObject({ title: 'Le chat du plan', data: { planTopic: 'plan_message', url: `blowy://plan/${p.id}/chat` } });
    expect(toGuest[0]?.body).not.toContain('devant');
    expect(planPushes(third.token).length).toBe(before.third);
    expect(planPushes(host.token).length).toBe(before.host);
  });

  it('annulé par qui pose : les places prévenues, pas qui pose ; « Tes plans » coupé : rien', async () => {
    const host = await person('Léa', 'femme');
    const guest = await person('Marc', 'homme');
    const muted = await person('Yann', 'homme');
    await muted.api.notifications.updateSettings({ plans: false });
    const p = await pose(host.api, '19:00', 'Apéro au comptoir');
    await guest.api.plans.join(p.id);
    await muted.api.plans.join(p.id);
    const hostBefore = planPushes(host.token).length;
    await host.api.plans.cancel(p.id);
    expect(planPushes(guest.token).at(-1)).toMatchObject({ title: 'Ton plan n’aura pas lieu', body: 'Il a été annulé. D’autres plans t’attendent dans le quartier.', data: { planTopic: 'plan_ended_early', url: 'blowy://quartier' } });
    expect(planPushes(host.token).length).toBe(hostBefore);
    expect(planPushes(muted.token)).toHaveLength(0);
  });

  it('pas assez de monde : le minuteur prévient les places encore là', async () => {
    const host = await person('Elsa', 'femme');
    const guest = await person('Gabin', 'homme');
    const p = await pose(host.api, '22:45', 'Concert dans la cour');
    await guest.api.plans.join(p.id);
    const start = Date.parse(db.plans.get(p.id)!.startsAt);
    const saved = w.clock.now().getTime();
    w.clock.advanceMinutes(Math.ceil((start - saved) / 60_000) - 50);
    await w.app.get(PlanJobs).runDue(w.clock.now());
    expect(db.plans.get(p.id)?.status).toBe('expired');
    for (const who of [host, guest]) expect(planPushes(who.token).at(-1)).toMatchObject({ body: 'Pas assez de monde cette fois. D’autres plans t’attendent dans le quartier.' });
  });

  it('le lendemain, 10 h : « C’était comment ? » pour les places confirmées, vers l’écran du lendemain', async () => {
    const host = await person('Nora', 'femme');
    const guest = await person('Jeanne', 'femme');
    const third = await person('Louise', 'femme');
    // Tard : tablée de 3.
    const p = await pose(host.api, '23:30', 'Dernier verre au comptoir');
    await guest.api.plans.join(p.id);
    await third.api.plans.join(p.id);
    expect(db.plans.get(p.id)?.status).toBe('confirmed');
    // Lendemain 10 h 05, heure de Paris.
    const day = db.plans.get(p.id)!.localDay;
    const next = new Date(`${day}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const target = Date.parse(`${next.toISOString().slice(0, 10)}T09:05:00Z`);
    w.clock.advanceMinutes(Math.ceil((target - w.clock.now().getTime()) / 60_000));
    await w.app.get(PlanJobs).runDue(w.clock.now());
    for (const who of [host, guest, third]) {
      expect(planPushes(who.token).at(-1)).toMatchObject({ title: 'C’était comment ?', data: { planTopic: 'plan_after', url: `blowy://plan/${p.id}/lendemain` } });
    }
  });

  it('builds : un appareil d’une ancienne build ne reçoit rien des plans ; ses réglages ne les montrent pas', async () => {
    const host = await person('Agathe', 'femme');
    const guest = await person('Clara', 'femme');
    const old = app(host.id, OLD_BUILD);
    const oldToken = `ExponentPushToken[old-${host.id.slice(0, 6)}]`;
    const oldView = await old.notifications.registerDevice({ token: oldToken, platform: 'ios', timeZone: 'Europe/Paris' });
    expect(oldView).not.toHaveProperty('plans');
    const p = await pose(host.api, '20:15', 'Karaoké entre voisins');
    await guest.api.plans.join(p.id);
    expect(planPushes(host.token)).toHaveLength(1);
    expect(sentTo(oldToken)).toHaveLength(0);
    const view = await host.api.notifications.settings();
    expect(view).toMatchObject({ plans: true, plansLabel: 'Tes plans', planChat: true, planChatLabel: 'Le chat de tes plans' });
    expect(Object.keys(view.kinds)).not.toContain('plan_confirmed');
  });

  it('relance de 17 h : un plan mis en avant si la séance n’est pas faite ; une fois par jour ; réglable ; builds « Plans »', async () => {
    const w2 = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    try {
      const prev = { w, db, pusher };
      w = w2;
      db = w.app.get<MemoryDb>(MEMORY_DB);
      pusher = w.app.get<MemoryPusher>(PUSHER);
      await w.app.get<PlacesRepository>(PLACES).add({
        id: BAR, zoneId: 'paris-3', city: 'paris', name: BAR_NAME, kind: 'bar', street: 'rue de Bretagne', lat: 48.8632, lng: 2.3622,
        cell: cellOf({ lat: 48.8632, lng: 2.3622 }), timezone: 'Europe/Paris', source: 'team', sourceRef: null, status: 'listed', reviewedAt: null, reviewedBy: null,
        createdAt: w.clock.now().toISOString(),
      });
      const host = await person('Rose', 'femme');
      const p = await pose(host.api, '21:00', 'Pétanque sous les lampions');
      const lou = await person('Lou', 'femme');
      const done = await person('Paul', 'homme');
      const muted = await person('Iris', 'femme');
      await muted.api.notifications.updateSettings({ planFeatured: false });
      expect((await muted.api.notifications.settings()).planFeatured).toBe(false);
      const old = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${lou.id}`, getClientInfo: () => ({ platform: 'ios', build: OLD_BUILD }) });
      const oldToken = `ExponentPushToken[old-${lou.id.slice(0, 6)}]`;
      await old.notifications.registerDevice({ token: oldToken, platform: 'ios', timeZone: 'Europe/Paris' });
      const s = await done.api.seance.get();
      await done.api.seance.answer({ day: s.day, answers: s.questions.map((q) => ({ questionId: q.id, skipped: true })) });
      const jobs = w.app.get(PlanFeaturedJobs);
      // 11 h : trop tôt.
      expect(await jobs.runDue(w.clock.now())).toBe(0);
      w.clock.advanceMinutes(6 * 60 + 5);
      expect(await jobs.runDue(w.clock.now())).toBeGreaterThanOrEqual(1);
      const toLou = planPushes(lou.token).filter((m) => (m.data as { planTopic?: string }).planTopic === 'plan_featured');
      expect(toLou).toHaveLength(1);
      expect(toLou[0]).toMatchObject({ title: 'Nino t’a trouvé un plan pour ce soir', data: { kind: 'minimoa_news', planId: p.id, url: 'blowy://chemin/seance' } });
      expect(sentTo(oldToken)).toHaveLength(0);
      for (const who of [done, muted, host]) expect(planPushes(who.token).some((m) => (m.data as { planTopic?: string }).planTopic === 'plan_featured')).toBe(false);
      expect([...db.planShowings.values()].some((x) => x.userId === lou.id && x.planId === p.id && x.featured && x.pushedAt)).toBe(true);
      // Une fois par jour.
      w.clock.advanceMinutes(30);
      await jobs.runDue(w.clock.now());
      expect(planPushes(lou.token).filter((m) => (m.data as { planTopic?: string }).planTopic === 'plan_featured')).toHaveLength(1);
      ({ w, db, pusher } = prev);
    } finally {
      await w2.close();
    }
  });
});
