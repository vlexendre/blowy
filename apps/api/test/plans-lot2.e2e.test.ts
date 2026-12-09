/**
 * Lot 2 « Le minimoa travaille » (ADR 0001, C3 et C4), en mémoire : la tablée dans la mise en avant et le « pourquoi »,
 * le plan mis en avant du Quartier, l'histoire de la tablée confirmée, « Ce que Nino sait de toi » et « Repartir de zéro ».
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { DailySeance, SeanceAnswersBody, TastesAnswers } from '@blowy/contract';
import { type Gender, addDays, cellOf, dayOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES } from '../src/modules/plans/tokens';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const BASE: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
const BAR = randomUUID();
const firstChoices = (s: DailySeance): SeanceAnswersBody => ({
  day: s.day,
  answers: s.questions.map((q) => (q.format === 'slider' ? { questionId: q.id, value: 20 } : { questionId: q.id, optionId: q.options[0]!.id })),
});

describe('Plans, lot 2 : le minimoa travaille', () => {
  let w: TestWorld;
  let db: MemoryDb;
  const person = async (name: string, gender: Gender, tastes: Partial<TastesAnswers> = {}) => {
    const id = randomUUID();
    const api: ApiClient = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    await api.me.onboard(onboardBody({ displayName: name, gender, tastes: { ...BASE, ...tastes } }));
    const ticket = await api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await api.me.setAvatar(ticket.path);
    return { id, api };
  };
  /** 20 jours de soins : Nourrir le soir, avant la faim (quotidien, nourrir, soir, devance). */
  const caring = (userId: string) => {
    const today = dayOf(w.clock.now());
    for (let i = 0; i < 20; i++) {
      const day = addDays(today, -i);
      db.careDays.set(`${userId}:${day}`, { userId, day, feed: 2, play: 0, nap: 0, cuddle: 0, morning: 0, daytime: 0, evening: 2, ahead: 2 });
    }
  };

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

  it('« pourquoi » et mise en avant : les réponses du jour en commun avec la tablée, sans prénom ; l’histoire de la tablée confirmée', async () => {
    const host = await person('Maya', 'femme', { quartier: 'par_coeur' });
    const guest = await person('Lina', 'femme', { quartier: 'arrive' });
    const viewer = await person('Paul', 'homme');
    for (const p of [host, guest, viewer]) await p.api.seance.answer(firstChoices(await p.api.seance.get()));
    caring(host.id);
    caring(guest.id);
    const p = await host.api.plans.pose({ title: 'Tisane et devinettes', day: 'tonight', time: '21:45', placeId: BAR, capacity: 6 });
    await guest.api.plans.join(p.id);
    expect((await guest.api.plans.get(p.id)).status).toBe('confirmed');

    // Qui regarde : la phrase des réponses du jour, en comptes seulement.
    const seen = await viewer.api.plans.get(p.id);
    expect(seen.why).toMatch(/^À cette table, on a répondu comme toi à 5 questions sur 5 aujourd’hui\.$/);
    expect(seen.story).toEqual([]);
    const home = await viewer.api.plans.home();
    expect(home.featured?.plan.id).toBe(p.id);
    expect(home.featured?.plan.featured).toBe(true);
    expect(home.featured?.line).toBe(seen.why);
    expect(JSON.stringify(home.featured)).not.toMatch(/Maya|Lina/);

    // L'histoire, pour une place confirmée : complément, puis soin commun (trait dicible partagé par deux).
    const story = (await guest.api.plans.get(p.id)).story;
    expect(story[0]).toBe('Maya connaît toutes les adresses. Toi, tu viens d’arriver.');
    expect(story.at(-1)).toBe('Maya et toi, vous vous occupez de votre minimoa avant qu’il ait faim. Des gens prévoyants.');
    expect(story.length).toBeLessThanOrEqual(3);
    expect(story.join(' ')).not.toMatch(/Paul/);
  });

  it('« Ce que Nino sait de toi », puis « Repartir de zéro » (les goûts restent)', async () => {
    const me = await person('Iris', 'femme');
    await me.api.seance.answer(firstChoices(await me.api.seance.get()));
    caring(me.id);
    const known = await me.api.seance.known();
    expect(known.tastes).toHaveLength(5);
    expect(known.care).toEqual(['Tu passes le voir tous les jours.', 'Tu le nourris surtout.', 'Plutôt le soir.', 'Tu t’en occupes avant qu’il ait faim.']);
    expect(known.careKnown).toBe(true);
    expect(known.seances).toBe('1 séance ces 30 derniers jours.');
    const fresh = await me.api.seance.forget();
    expect(fresh).toMatchObject({ care: [], careKnown: false, seances: 'Pas encore de séance ces 30 derniers jours.' });
    expect(fresh.tastes).toHaveLength(5);
    expect([...db.seanceAnswers.values()].some((a) => a.userId === me.id)).toBe(false);
    expect([...db.careDays.values()].some((c) => c.userId === me.id)).toBe(false);
    expect(db.visionSignals.some((s) => s.userId === me.id && s.source === 'daily')).toBe(false);
  });
});
