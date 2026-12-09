/**
 * La séance du jour commune (docs/adr/0001-plans.md, Correction C2), en mémoire : la même séance pour tout le monde le
 * même jour, gelée ; « je passe » ne compte pour rien ; réponses idempotentes ; ce que le minimoa retient ; le plan de
 * ce soir tendu en fin de séance ; le minuteur gèle le lendemain ; les anciennes builds gardent `/v1/chemin`.
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { DailySeance, SeanceAnswersBody, TastesAnswers } from '@blowy/contract';
import { addDays, cellOf, dayOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES } from '../src/modules/plans/tokens';
import { SeanceJobs } from '../src/modules/seance/application/seance.jobs';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, errorCode, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const TASTES: TastesAnswers = { envie: 'verre', table: 'lance', quartier: 'par_coeur', curiosite: 'sortie', fin: 'tot' };
const BAR = randomUUID();

/** Premier choix partout (curseurs à 20). */
const firstChoices = (s: DailySeance): SeanceAnswersBody => ({
  day: s.day,
  answers: s.questions.map((q) => (q.format === 'slider' ? { questionId: q.id, value: 20 } : { questionId: q.id, optionId: q.options[0]!.id })),
});

describe('Séance du jour commune', () => {
  let w: TestWorld;
  let db: MemoryDb;
  const app = (id: string, build = PLANS_BUILD): ApiClient => createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build }) });
  const person = async (name: string, gender: 'femme' | 'homme' = 'femme') => {
    const id = randomUUID();
    const api = app(id);
    await api.me.onboard(onboardBody({ displayName: name, gender, tastes: TASTES }));
    const ticket = await api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await api.me.setAvatar(ticket.path);
    return { id, api };
  };

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    await w.app.get<PlacesRepository>(PLACES).add({
      id: BAR,
      zoneId: 'paris-3',
      city: 'paris',
      name: 'Le Petit Zinc',
      kind: 'bar',
      street: 'rue de Bretagne',
      lat: 48.8632,
      lng: 2.3622,
      cell: cellOf({ lat: 48.8632, lng: 2.3622 }),
      timezone: 'Europe/Paris',
      source: 'team',
      sourceRef: null,
      status: 'listed',
      reviewedAt: null,
      reviewedBy: null,
      createdAt: w.clock.now().toISOString(),
    });
  });
  afterAll(() => w.close());

  it('la même séance, les mêmes 5 questions dans le même ordre, pour deux personnes', async () => {
    const a = await person('Camille');
    const b = await person('Tom', 'homme');
    const sa = await a.api.seance.get();
    const sb = await b.api.seance.get();
    expect(sa.state).toBe('todo');
    expect(sa.questions).toHaveLength(5);
    expect(sa.title).not.toBe('');
    expect(sa.questions.map((q) => q.id)).toEqual(sb.questions.map((q) => q.id));
    expect(sa.day).toBe(dayOf(w.clock.now()));
    expect(db.dailySeances.get(sa.day)?.questionIds).toEqual(sa.questions.map((q) => q.id));
  });

  it('répondre : ce que le minimoa retient, idempotent ; la séance est faite', async () => {
    const p = await person('Léa');
    const s = await p.api.seance.get();
    const r = await p.api.seance.answer(firstChoices(s));
    expect(r.alreadyRecorded).toBe(false);
    expect(r.learned).toEqual(expect.any(String));
    const again = await p.api.seance.answer(firstChoices(s));
    expect(again).toMatchObject({ alreadyRecorded: true, learned: r.learned });
    expect((await p.api.seance.get()).state).toBe('done');
    expect([...db.seanceAnswers.values()].filter((x) => x.userId === p.id)).toHaveLength(5);
  });

  it('« je passe » ne compte pour rien : tout passé, rien de retenu, aucun signal', async () => {
    const p = await person('Inès');
    const s = await p.api.seance.get();
    const r = await p.api.seance.answer({ day: s.day, answers: s.questions.map((q) => ({ questionId: q.id, skipped: true })) });
    expect(r.learned).toBeNull();
    const rows = [...db.seanceAnswers.values()].filter((x) => x.userId === p.id);
    expect(rows.every((x) => x.skipped && x.signal === null && x.axis === null)).toBe(true);
    expect((await p.api.seance.get()).state).toBe('done');
  });

  it('réponses refusées : question en moins, jour d’hier', async () => {
    const p = await person('Malo', 'homme');
    const s = await p.api.seance.get();
    const body = firstChoices(s);
    expect(await errorCode(p.api.seance.answer({ ...body, answers: body.answers.slice(0, 4) }))).toBe('invalid');
    expect(await errorCode(p.api.seance.answer({ ...body, day: addDays(s.day, -1) }))).toBe('conflict');
  });

  it('la fin de séance tend le plan de ce soir, et mon plan confirmé de ce soir', async () => {
    const host = await person('Nina');
    const posed = await host.api.plans.pose({ title: 'Qui pour refaire le monde', day: 'tonight', time: '20:30', placeId: BAR, capacity: 4 });
    const p = await person('Zoé');
    const s = await p.api.seance.get();
    const r = await p.api.seance.answer(firstChoices(s));
    expect(r.tonight?.plan.id).toBe(posed.id);
    expect(r.tonight?.others).toBe(0);
    expect(r.mine).toBeNull();
    // Zoé s'assoit : deux personnes protégées, un bar avant 22 h, la tablée est confirmée.
    await p.api.plans.join(posed.id);
    const host2 = await host.api.seance.answer(firstChoices(await host.api.seance.get()));
    expect(host2.mine?.id).toBe(posed.id);
    expect(host2.tonight).toBeNull();
  });

  it('le minuteur gèle la séance du lendemain (une seule fois)', async () => {
    const jobs = w.app.get(SeanceJobs);
    await jobs.runDue(w.clock.now());
    const tomorrow = addDays(dayOf(w.clock.now()), 1);
    const frozen = db.dailySeances.get(tomorrow);
    expect(frozen?.questionIds).toHaveLength(5);
    await jobs.runDue(w.clock.now());
    expect(db.dailySeances.get(tomorrow)).toEqual(frozen);
    expect(frozen?.stepId).not.toBe(db.dailySeances.get(dayOf(w.clock.now()))?.stepId);
  });

  it('D12 : les trois dernières semaines (faite, manquée, à venir), « je passe » compris ; aujourd’hui pas faite : à venir', async () => {
    const p = await person('Inès');
    const before = (await p.api.seance.get()).streak!;
    expect(before.weeks).toHaveLength(3);
    const today = dayOf(w.clock.now());
    const idx = (before.weeks![2]!.monday <= today ? Math.round((Date.parse(today) - Date.parse(before.weeks![2]!.monday)) / 86_400_000) : -1);
    expect(before.weeks![2]!.days[idx]).toBe('future');
    // Les jours d'avant l'inscription ne sont jamais « manqués ».
    expect(before.weeks![0]!.days.every((d) => d === 'none')).toBe(true);
    expect(before.weeks!.flat().flatMap((x) => x.days)).not.toContain('missed');
    // Tout passer compte comme une séance faite.
    const s = await p.api.seance.get();
    await p.api.seance.answer({ day: s.day, answers: s.questions.map((q) => ({ questionId: q.id, skipped: true })) });
    const after = (await p.api.seance.get()).streak!;
    expect(after.weeks![2]!.days[idx]).toBe('done');
    expect(after.weeks![2]!.days.slice(idx + 1).every((d) => d === 'future')).toBe(true);
    expect(after.weeks![2]!.days.slice(0, idx).every((d) => d === 'none')).toBe(true);
    expect(after.week[idx]).toBe(true);
  });

  it('anciennes builds : la séance commune n’existe pas pour elles', async () => {
    const p = await person('Hugo', 'homme');
    expect(await errorCode(app(p.id, PLANS_BUILD - 1).seance.get())).toBe('not_found');
  });
});
