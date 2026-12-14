/**
 * Les étoiles et la vision qui se précise (W-A3, W-B5b, W-Soin) : le gain de chaque action, jamais un total inventé.
 * +3 par réponse (test de vision repassé, questions du jour, « je passe » exclu), +10 par geste de soin accepté, une fois
 * par geste et par jour ; la confiance des axes avant et après, telle que le calcul la donne.
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createApiClient } from '@blowy/api-client';
import type { DailySeance, SeanceAnswersBody } from '@blowy/contract';
import { VISION_TEST } from '@blowy/domain';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MemoryDb } from '../src/persistence/memory-db';
import { StarsJobs } from '../src/modules/stars/application/stars.jobs';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, onboardBody, startWorld } from './helpers';

const PLANS_BUILD = 70;
const firstChoices = (s: DailySeance): SeanceAnswersBody => ({
  day: s.day,
  answers: s.questions.map((q) => (q.format === 'slider' ? { questionId: q.id, value: 20 } : { questionId: q.id, optionId: q.options[0]!.id })),
});

describe('étoiles et vision qui se précise', () => {
  let w: TestWorld;
  beforeEach(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
  });
  afterEach(() => w.close());
  const person = async (): Promise<ApiClient> => {
    const id = randomUUID();
    const api = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    await api.me.onboard(onboardBody());
    return api;
  };

  it('soin : +10 au premier geste de ce type du jour, 0 ensuite, de nouveau 10 le lendemain', async () => {
    const api = await person();
    expect((await api.pet.care('feed')).starsEarned).toBe(10);
    expect((await api.pet.care('nap')).starsEarned).toBe(10);
    expect((await api.pet.get()).starsEarned).toBeUndefined();
    // Quelques heures plus tard, il a de nouveau faim : le geste est accepté, mais déjà compté aujourd'hui.
    w.clock.advanceHours(8);
    expect((await api.pet.care('feed')).starsEarned).toBe(0);
    w.clock.advanceDays(1);
    expect((await api.pet.care('feed')).starsEarned).toBe(10);
  });

  it('questions du jour : +3 par réponse, la vision avant et après ; renvoyer ne rapporte rien', async () => {
    const api = await person();
    const seance = await api.seance.get();
    const body = firstChoices(seance);
    const r = await api.seance.answer(body);
    expect(r.starsEarned).toBe(3 * body.answers.length);
    expect(r.vision?.before).toBeDefined();
    expect(Object.values(r.vision?.after ?? {}).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(Object.values(r.vision?.before ?? {}).reduce((a, b) => a + b, 0));
    const again = await api.seance.answer(body);
    expect(again.starsEarned ?? 0).toBe(0);
  });

  it('test repassé : aperçu au fil des réponses (rien d’enregistré), puis +3 par réponse', async () => {
    const api = await person();
    const mine = await api.vision.mine();
    const partial = VISION_TEST.slice(0, 4).map((q) => ({ questionId: q.id, choice: 1 as const }));
    const preview = await api.vision.previewTest(partial);
    expect(Object.keys(preview.after)).toEqual(['foyer', 'ancrage', 'elan', 'rythme', 'cap']);
    expect(await api.vision.mine()).toEqual(mine);
    const all = VISION_TEST.map((q) => ({ questionId: q.id, choice: 1 as const }));
    expect((await api.vision.retakeTest(all)).starsEarned).toBe(36);
  });
});

describe('total des étoiles et reprise de l’historique', () => {
  let w: TestWorld;
  beforeEach(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD) });
  });
  afterEach(() => w.close());
  const person = async (): Promise<{ id: string; api: ApiClient }> => {
    const id = randomUUID();
    const api = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    await api.me.onboard(onboardBody());
    return { id, api };
  };

  it('Me.stars : le test de l’inscription, puis chaque gain ; un geste déjà compté ne change rien', async () => {
    const { api } = await person();
    // onboardBody répond aux 12 situations : 36 étoiles.
    expect((await api.me.get()).stars).toBe(36);
    await api.pet.care('feed');
    expect((await api.me.get()).stars).toBe(46);
    w.clock.advanceHours(8);
    await api.pet.care('feed');
    expect((await api.me.get()).stars).toBe(46);
    const s = await api.seance.answer(firstChoices(await api.seance.get()));
    expect((await api.me.get()).stars).toBe(46 + (s.starsEarned ?? 0));
  });

  it('reprise : les gains d’avant le registre, une seule fois, sans double compte avec les gains du moment', async () => {
    const { id, api } = await person();
    await api.pet.care('feed');
    await api.seance.answer(firstChoices(await api.seance.get()));
    const before = (await api.me.get()).stars ?? 0;
    // Le registre perdu (comptes d'avant la migration) : la reprise retrouve exactement les mêmes gains.
    const db = w.app.get<MemoryDb>(MEMORY_DB);
    for (const k of [...db.starGrants.keys()]) if (k.startsWith(`${id}|`)) db.starGrants.delete(k);
    expect((await api.me.get()).stars).toBe(0);
    const jobs = w.app.get(StarsJobs, { strict: false });
    expect(await jobs.runDue(w.clock.now())).toBeGreaterThan(0);
    expect((await api.me.get()).stars).toBe(before);
    // Idempotente : un compte repris n'est plus retraité, et rejouer sa reprise n'ajoute rien.
    expect(await jobs.reprise(id, w.clock.now())).toBe(0);
    await jobs.runDue(w.clock.now());
    expect((await api.me.get()).stars).toBe(before);
    // Un gain du moment déjà repris ne compte pas deux fois.
    expect((await api.pet.care('nap')).starsEarned).toBe(10);
    expect((await api.me.get()).stars).toBe(before + 10);
  });

  it('la suppression du compte efface ses étoiles (cascade)', async () => {
    const { id, api } = await person();
    await api.me.remove();
    const db = w.app.get<MemoryDb>(MEMORY_DB);
    expect([...db.starGrants.keys()].some((k) => k.startsWith(`${id}|`))).toBe(false);
  });
});
