/**
 * Le cœur historique dans les builds « Plans » (fondateur, 9/12) : la fin de la séance commune porte « Ta personne du
 * jour » en plus du plan (une, ou trois avec Minimoa+), choisie parmi les présentations du jour qui ont répondu comme
 * moi aux mêmes questions aujourd'hui ; puis le coucou, le lien et le chat à deux, notifiés, de bout en bout.
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { DailySeance, SeanceAnswersBody, TastesAnswers } from '@blowy/contract';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { MemoryPusher } from '../src/integrations/push/memory-pusher';
import { PUSHER } from '../src/integrations/push/pusher';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, errorCode, onboardBody, startWorld } from './helpers';

const PLANS_BUILD = 70;
const TASTES: TastesAnswers = { envie: 'verre', table: 'lance', quartier: 'par_coeur', curiosite: 'sortie', fin: 'tot' };
const firstChoices = (s: DailySeance): SeanceAnswersBody => ({
  day: s.day,
  answers: s.questions.map((q) => (q.format === 'slider' ? { questionId: q.id, value: 20 } : { questionId: q.id, optionId: q.options[0]!.id })),
});

describe('Ta personne du jour (builds « Plans »)', () => {
  let w: TestWorld;
  let db: MemoryDb;
  let pusher: MemoryPusher;
  const app = (id: string): ApiClient => createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
  const person = async (name: string) => {
    const id = randomUUID();
    const api = app(id);
    await api.me.onboard(onboardBody({ displayName: name, gender: 'femme', tastes: TASTES }));
    const token = `ExponentPushToken[${name}-${id.slice(0, 6)}]`;
    await api.notifications.registerDevice({ token, platform: 'ios', timeZone: 'Europe/Paris' });
    return { id, api, token };
  };

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    pusher = w.app.get<MemoryPusher>(PUSHER);
  });
  afterAll(() => w.close());

  it('fin de séance : la personne du jour (qui a répondu comme moi aujourd’hui), sans ses réponses ; vide honnête sinon', async () => {
    const seul = await person('Solène');
    const alone = await seul.api.seance.answer(firstChoices(await seul.api.seance.get()));
    expect(alone.people).toEqual([]);
    expect(alone.peopleEmpty?.reason).toBeTruthy();

    const b = await person('Bérénice');
    await b.api.seance.answer(firstChoices(await b.api.seance.get()));
    const a = await person('Alma');
    const r = await a.api.seance.answer(firstChoices(await a.api.seance.get()));
    expect(r.people).toHaveLength(1);
    const p = r.people![0]!;
    expect([b.id, seul.id]).toContain(p.suggestion.user.id);
    expect(p.title).toBe('Ta personne du jour');
    expect(p.together.points.length).toBeGreaterThan(0);
    expect(p.opener.text).toBeTruthy();
    expect(r.peopleEmpty).toBeNull();
    // Rejouée : la même personne (aucun coucou compté).
    expect((await a.api.seance.answer(firstChoices(await a.api.seance.get()))).people?.[0]?.suggestion.user.id).toBe(p.suggestion.user.id);
  });

  it('D11 : la fin de séance se relit par GET /v1/seance, personnes figées pour la journée, sans coucou compté', async () => {
    const x = await person('Xénia');
    await x.api.seance.answer(firstChoices(await x.api.seance.get()));
    const y = await person('Yaëlle');
    expect((await y.api.seance.get()).result).toBeUndefined();
    const posted = await y.api.seance.answer(firstChoices(await y.api.seance.get()));
    const ids = posted.people!.map((p) => p.suggestion.user.id);
    const sentBefore = pusher.outbox.length;
    const encountersBefore = db.encounters.size;
    // Plus tard dans la journée, d'autres répondent pareil : la personne du jour ne change pas.
    for (const n of ['Zoé', 'Zélie']) {
      const z = await person(n);
      await z.api.seance.answer(firstChoices(await z.api.seance.get()));
    }
    const read = await y.api.seance.get();
    expect(read.state).toBe('done');
    expect(read.result?.people?.map((p) => p.suggestion.user.id)).toEqual(ids);
    expect(read.result?.alreadyRecorded).toBe(true);
    expect((await y.api.seance.get()).result?.people?.map((p) => p.suggestion.user.id)).toEqual(ids);
    // Aucun coucou ni aucune présentation comptée par la relecture.
    expect(db.encounters.size).toBe(encountersBefore);
    expect(pusher.outbox.slice(sentBefore).some((m) => m.data?.kind === 'waved')).toBe(false);
  });

  it('« Pas cette fois » : la personne sort de la personne du jour et des présentations du jour, sans rien dire ni écrire de refus', async () => {
    const k = await person('Katia');
    await k.api.seance.answer(firstChoices(await k.api.seance.get()));
    const l = await person('Léna');
    const r = await l.api.seance.answer(firstChoices(await l.api.seance.get()));
    const target = r.people![0]!.suggestion.user.id;
    const sentBefore = pusher.outbox.length;
    const encountersBefore = db.encounters.size;
    expect(await l.api.encounters.skip(target)).toEqual({ ok: true });
    expect(await l.api.encounters.skip(target)).toEqual({ ok: true }); // idempotent
    expect((await l.api.seance.get()).result?.people?.some((p) => p.suggestion.user.id === target)).toBe(false);
    expect((await l.api.encounters.list()).suggestions.some((s) => s.user.id === target)).toBe(false);
    // Rien pour l'autre : ni notification, ni rencontre écrite (aucun refus).
    expect(pusher.outbox.length).toBe(sentBefore);
    expect(db.encounters.size).toBe(encountersBefore);
    // Soi-même : refusé ; une ancienne build : la route n'existe pas.
    expect(await errorCode(l.api.encounters.skip(l.id))).toBe('invalid');
    const old = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${l.id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD - 1 }) });
    expect(await errorCode(old.encounters.skip(target))).toBe('not_found');
    // Le lendemain, la personne peut revenir (écartée pour la journée seulement).
    w.clock.advanceDays(1);
    expect(db.encounterSkips.size).toBeGreaterThan(0);
  });

  it('Minimoa+ : jusqu’à trois personnes du jour, toutes différentes', async () => {
    const others = [await person('Clara'), await person('Dina'), await person('Eva')];
    for (const o of others) await o.api.seance.answer(firstChoices(await o.api.seance.get()));
    const plus = await person('Fanny');
    db.profiles.set(plus.id, { ...db.profiles.get(plus.id)!, plusUntil: '2030-01-01T00:00:00.000Z' });
    const r = await plus.api.seance.answer(firstChoices(await plus.api.seance.get()));
    expect(r.people).toHaveLength(3);
    expect(new Set(r.people!.map((x) => x.suggestion.user.id)).size).toBe(3);
  });

  it('le cœur : coucou à la personne du jour → notifiée ; accepté → lien → chat à deux, notifié', async () => {
    const g = await person('Gaëlle');
    await g.api.seance.answer(firstChoices(await g.api.seance.get()));
    const h = await person('Hana');
    const r = await h.api.seance.answer(firstChoices(await h.api.seance.get()));
    const target = r.people![0]!.suggestion.user.id;
    const them = target === g.id ? g : { id: target, api: app(target), token: [...db.pushDevices.values()].find((d) => d.userId === target)?.token ?? '' };
    // Les présentations du jour (GET /v1/encounters) restent servies aux builds « Plans ».
    expect((await h.api.encounters.list()).suggestions.some((s) => s.user.id === target)).toBe(true);
    await h.api.encounters.wave(target);
    expect(pusher.outbox.filter((m) => m.to === them.token).some((m) => m.data?.kind === 'waved')).toBe(true);
    const incoming = (await them.api.encounters.list()).incoming.find((x) => x.from.id === h.id)!;
    const link = await them.api.encounters.accept(incoming.id);
    expect((await h.api.links.list()).some((l) => l.id === link.id)).toBe(true);
    await h.api.links.send(link.id, { body: 'Salut ! Toi aussi tu aimes les cafés lents ?' });
    expect((await them.api.links.messages(link.id)).messages.some((m) => m.body?.startsWith('Salut'))).toBe(true);
    expect(pusher.outbox.filter((m) => m.to === them.token).some((m) => m.data?.kind === 'message')).toBe(true);
  });
});
