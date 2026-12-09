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
import { PlanJobs } from '../src/modules/plans/application/plan.jobs';
import { type TestWorld, errorCode, onboardBody, startWorld, upload } from './helpers';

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

    // Revue globale M3 : face à une seule autre personne (qui pose seule), jamais ses réponses, même en comptes.
    const solo = await person('Rémi', 'homme');
    await solo.api.seance.answer(firstChoices(await solo.api.seance.get()));
    const alone = await solo.api.plans.pose({ title: 'Échecs au comptoir', day: 'tonight', time: '20:15', placeId: BAR, capacity: 6 });
    const lone = await viewer.api.plans.get(alone.id);
    expect(lone.why ?? '').not.toMatch(/répondu comme toi/);

    // L'histoire, pour une place confirmée : complément, puis soin commun (trait dicible partagé par deux).
    const story = (await guest.api.plans.get(p.id)).story;
    expect(story[0]).toBe('Maya connaît toutes les adresses. Toi, tu viens d’arriver.');
    expect(story.at(-1)).toBe('Maya et toi, vous vous occupez de votre minimoa avant qu’il ait faim. Des gens prévoyants.');
    expect(story.length).toBeLessThanOrEqual(3);
    expect(story.join(' ')).not.toMatch(/Paul/);
    // Carte partagée : les mêmes faits, sans aucun prénom.
    const shared = (await guest.api.plans.get(p.id)).storyShared ?? [];
    expect(shared).toHaveLength(story.length);
    expect(shared.join(' ')).not.toMatch(/Maya|Lina|Paul/);
    expect(shared[0]).toBe('À cette table, quelqu’un connaît toutes les adresses et quelqu’un vient d’arriver.');
    expect(shared.at(-1)).toBe('2 personnes de cette table s’occupent de leur minimoa avant qu’il ait faim. Des gens prévoyants.');
    // Qui n'a pas de place confirmée : rien.
    expect((await viewer.api.plans.get(p.id)).storyShared ?? []).toEqual([]);
  });

  it('« Aujourd’hui à Paris » : part réelle arrondie vers le bas, rien sous 50 réponses ou 10 pareilles', async () => {
    const seed = (s: DailySeance, n: number, same: number, questionIndex = 0) => {
      const q = s.questions[questionIndex]!;
      for (let i = 0; i < n; i++) {
        const userId = randomUUID();
        const optionId = i < same ? q.options[0]!.id : q.options[1]!.id;
        db.seanceAnswers.set(`${userId}:${s.day}:${q.id}`, { userId, day: s.day, questionId: q.id, optionId, value: null, skipped: false, axis: null, signal: null, answeredAt: w.clock.now().toISOString(), city: 'paris' });
      }
    };
    const first = await person('Hugo', 'homme');
    const s = await first.api.seance.get();
    const q0 = s.questions.findIndex((q) => q.format !== 'slider');
    expect(q0).toBeGreaterThanOrEqual(0);
    const q = s.questions[q0]!;
    const existing = () => [...db.seanceAnswers.values()].filter((a) => a.day === s.day && a.questionId === q.id && a.city === 'paris' && !a.skipped);
    const before = existing();
    const sameBefore = before.filter((a) => a.optionId === q.options[0]!.id).length;
    // Avec la mienne, 49 réponses : rien.
    seed(s, 48 - before.length, 40 - sameBefore, q0);
    const r1 = await first.api.seance.answer(firstChoices(s));
    expect(existing()).toHaveLength(49);
    expect(r1.todayIn ?? null).toBeNull();
    expect([...db.seanceAnswers.values()].find((a) => a.userId === first.id)?.city).toBe('paris');
    // 30 autres réponses (aucune pareille), puis la mienne : 80 réponses, 42 pareilles → 52 % (52,5 arrondi vers le bas).
    seed(s, 30, 0, q0);
    const second = await person('Lou', 'femme');
    const r2 = await second.api.seance.answer(firstChoices(s));
    expect(existing()).toHaveLength(80);
    expect(r2.todayIn?.city).toBe('Paris');
    expect(r2.todayIn?.line).toMatch(/^Aujourd’hui à Paris, 52 % ont répondu comme toi à « .+ »$/);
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

  it('souvenirs et « Le mois du quartier » : plans vécus, espèce seule des autres, Audience ; chiffres agrégés à partir de 20 plans', async () => {
    const host = await person('Maya', 'femme');
    const guest = await person('Lina', 'femme');
    const p = await host.api.plans.pose({ title: 'Qui pour refaire le monde', day: 'tonight', time: '21:45', placeId: BAR, capacity: 6 });
    await guest.api.plans.join(p.id);
    expect((await guest.api.plans.souvenirs()).items).toEqual([]);
    // Le plan a lieu, puis le lendemain : bonjour mutuel.
    const start = Date.parse(db.plans.get(p.id)!.startsAt);
    w.clock.advanceMinutes(Math.ceil((start - w.clock.now().getTime()) / 60_000) + 12 * 60);
    await w.app.get(PlanJobs).runDue(w.clock.now());
    expect(db.plans.get(p.id)?.status).toBe('ended');
    await guest.api.plans.answerAfter(p.id, { hellos: [host.id] });
    await host.api.plans.answerAfter(p.id, { hellos: [guest.id] });
    const [souvenir] = (await guest.api.plans.souvenirs()).items;
    expect(souvenir).toMatchObject({ planId: p.id, title: 'Qui pour refaire le monde', kind: 'bar', table: 2, links: 1 });
    // Les inconnus : les autres minimoas montrés (moi exclue).
    expect(souvenir?.line).toBe('1 inconnu, 0 silence gênant (d’après Nino).');
    expect(souvenir?.pets.filter((x) => x.name === '')).toHaveLength(1);
    expect(souvenir?.pets.map((x) => x.name).sort()).toEqual(['', 'Nino']);
    expect(JSON.stringify(souvenir)).not.toMatch(/Maya|Petit Zinc|rue de Bretagne/);
    // Bloquée : son minimoa et le lien disparaissent du souvenir.
    await guest.api.safety.block(host.id);
    const after = (await guest.api.plans.souvenirs()).items[0];
    expect(after).toMatchObject({ table: 2, links: 0 });
    expect(after?.pets).toHaveLength(1);
    // Bloquée : elle n'est plus comptée parmi les inconnus (le nombre suit les minimoas montrés).
    expect(after?.line).toBe('0 inconnu, 0 silence gênant (d’après Nino).');

    // Le mois du quartier : rien sous 20 plans ; puis 20 plans dans la zone.
    w.clock.advanceDays(30);
    expect((await guest.api.plans.recap()).recap).toBeNull();
    const base = db.plans.get(p.id)!;
    // Titre du mois (revue globale I4) : relu, d'un plan que je peux voir, ni « Entre filles », ni sans qui pose. Les
    // trois premiers (plus anciens) sont écartés : qui pose est bloquée, « Entre filles », plus de qui pose.
    const other = await person('Jade', 'femme');
    const special: Record<number, Partial<typeof base>> = {
      0: { title: 'Titre de Maya, bloquée', titleReview: 'ok' },
      1: { title: 'Entre nous', titleReview: 'ok', womenOnly: true, hostId: other.id },
      2: { title: 'Sans personne', titleReview: 'ok', hostId: null },
      3: { title: 'Soupe à l’oignon à 23 h', titleReview: 'ok', hostId: other.id },
    };
    for (let i = 0; i < 19; i++) {
      const id = randomUUID();
      db.plans.set(id, { ...base, id, title: `Plan ${i}`, titleReview: 'pending', shareCode: null, createdAt: new Date(Date.parse(base.createdAt) + (i + 1) * 1000).toISOString(), ...special[i] });
    }
    const inZone = [...db.plans.values()].filter((x) => x.zoneId === base.zoneId && x.localDay.slice(0, 7) === base.localDay.slice(0, 7) && x.status !== 'removed').length;
    expect(inZone).toBeGreaterThanOrEqual(20);
    const r = (await guest.api.plans.recap()).recap;
    expect(r).toMatchObject({ month: base.localDay.slice(0, 7), posed: inZone, eatShare: 0, titleOfMonth: 'Soupe à l’oignon à 23 h', me: { plans: 1, strangers: 1, stayed: 0 } });
    expect(r?.monthLabel).toBe('novembre');
    expect(await errorCode(guest.api.plans.recap('2099-01'))).toBe('invalid');
  });
});
