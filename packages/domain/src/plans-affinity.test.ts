/** Lot 2 (ADR 0001, C3 et C4) : signaux de soin, affinité, terme « Tablée », histoire de la tablée. */
import { describe, expect, it } from 'vitest';
import type { CareDayCounts } from './care';
import { type Day, addDays } from './days';
import {
  type AffinityAnswer,
  type CareStyle,
  type RankPlan,
  type StoryMember,
  UNKNOWN_CARE_STYLE,
  careStyle,
  pairAffinity,
  planScore,
  rankPlans,
  tableStoryFacts,
  todayAgreement,
} from './plans';

const TODAY: Day = '2027-01-15';
const zero: CareDayCounts = { feed: 0, play: 0, nap: 0, cuddle: 0, morning: 0, daytime: 0, evening: 0, ahead: 0 };
const days = (n: number, c: Partial<CareDayCounts>) => Array.from({ length: n }, (_, i) => ({ ...zero, ...c, day: addDays(TODAY, -i) }));
const answer = (day: Day, questionId: string, optionId: string | null, value: number | null = null, skipped = false): AffinityAnswer => ({ day, questionId, optionId, value, skipped });
const care = (c: Partial<CareStyle>): CareStyle => ({ ...UNKNOWN_CARE_STYLE, ...c });

describe('careStyle', () => {
  it('rien sous 7 jours avec un soin', () => {
    expect(careStyle(days(6, { feed: 3, morning: 3, ahead: 3 }), TODAY)).toEqual(UNKNOWN_CARE_STYLE);
  });
  it('seuils : 20 jours → quotidien ; 40 % → geste ; moitié → moment ; 60 % → devance', () => {
    expect(careStyle(days(20, { feed: 2, play: 1, evening: 3, ahead: 2 }), TODAY)).toEqual({ rythme: 'quotidien', geste: 'nourrir', moment: 'soir', attention: 'devance' });
    expect(careStyle(days(19, { feed: 1, play: 1, nap: 1, cuddle: 1, morning: 2, evening: 2 }), TODAY)).toEqual({ rythme: 'a_son_heure', geste: 'un_peu_de_tout', moment: 'matin', attention: 'repond' });
  });
  it('hors des 28 jours : ignoré', () => {
    const old = days(10, { feed: 1, morning: 1 }).map((d) => ({ ...d, day: addDays(d.day, -40) }));
    expect(careStyle(old, TODAY)).toEqual(UNKNOWN_CARE_STYLE);
  });
});

describe('pairAffinity', () => {
  const many = (opt: (i: number) => string) => Array.from({ length: 10 }, (_, i) => answer(addDays(TODAY, -(i % 5)), `q${i}`, opt(i)));
  it('symétrique ; profil vide = 30 + 20, jamais 0', () => {
    const a = { answers: many(() => 'x'), care: care({ rythme: 'quotidien' }) };
    const b = { answers: many((i) => (i < 7 ? 'x' : 'y')), care: care({ rythme: 'quotidien', geste: 'jouer' }) };
    expect(pairAffinity(a, b, TODAY)).toEqual(pairAffinity(b, a, TODAY));
    expect(pairAffinity({ answers: [], care: UNKNOWN_CARE_STYLE }, { answers: [], care: UNKNOWN_CARE_STYLE }, TODAY).score).toBe(50);
  });
  it('un accord de plus ne baisse jamais le score ; « je passe » ne compte pas', () => {
    const a = { answers: many(() => 'x'), care: UNKNOWN_CARE_STYLE };
    const fewer = pairAffinity(a, { answers: many((i) => (i < 6 ? 'x' : 'y')), care: UNKNOWN_CARE_STYLE }, TODAY);
    const more = pairAffinity(a, { answers: many((i) => (i < 7 ? 'x' : 'y')), care: UNKNOWN_CARE_STYLE }, TODAY);
    expect(more.score).toBeGreaterThanOrEqual(fewer.score);
    const skipped = { answers: many(() => 'x').map((x) => ({ ...x, skipped: true })), care: UNKNOWN_CARE_STYLE };
    expect(pairAffinity(a, skipped, TODAY).answers.shared).toBe(0);
  });
  it('deux a_son_heure valent deux quotidien ; curseurs à 20 ou moins se rejoignent', () => {
    const s = (r: CareStyle['rythme']) => pairAffinity({ answers: [], care: care({ rythme: r }) }, { answers: [], care: care({ rythme: r }) }, TODAY).score;
    expect(s('a_son_heure')).toBe(s('quotidien'));
    const sl = (v: number) => pairAffinity({ answers: Array.from({ length: 5 }, (_, i) => answer(TODAY, `s${i}`, null, 50)), care: UNKNOWN_CARE_STYLE }, { answers: Array.from({ length: 5 }, (_, i) => answer(TODAY, `s${i}`, null, v)), care: UNKNOWN_CARE_STYLE }, TODAY);
    expect(sl(70).answers.agreed).toBe(5);
    expect(sl(71).answers.agreed).toBe(0);
  });
  it('accord du jour : mes réponses partagées par une personne au moins', () => {
    const mine = [answer(TODAY, 'a', '1'), answer(TODAY, 'b', '2'), answer(TODAY, 'c', '3', null, true)];
    expect(todayAgreement(mine, [[answer(TODAY, 'a', '1')], [answer(TODAY, 'b', '9')]], TODAY)).toEqual({ agreed: 1, answered: 2 });
  });
});

describe('rankPlans avec la tablée', () => {
  const viewer = { userId: 'v', gender: 'homme' as const, tastes: {} };
  const plan = (id: string, tableAffinity: number): RankPlan => ({ id, kind: 'bar', band: 'autour', localStartMinutes: 21 * 60, minTable: 3, seats: [{ gender: 'homme', status: 'confirmed', host: true }], tableAffinity });
  it('l’affinité avec la tablée range (× 0,4), sans jamais exclure', () => {
    const ranked = rankPlans(viewer, [plan('a', 20), plan('b', 90)], TODAY);
    expect(ranked.map((p) => p.id)).toEqual(['b', 'a']);
    expect(planScore(viewer, plan('b', 100))).toBe(40);
  });
});

describe('tableStoryFacts', () => {
  const m = (userId: string, x: Partial<StoryMember> = {}): StoryMember => ({ userId, tastes: {}, tags: [], care: UNKNOWN_CARE_STYLE, ...x });
  it('un fait par famille, dans l’ordre, trois au plus', () => {
    const facts = tableStoryFacts('me', [
      m('me', { tastes: { quartier: 'arrive' }, tags: [{ day: TODAY, tag: 'calme' }], care: care({ attention: 'devance' }) }),
      m('cam', { tastes: { quartier: 'par_coeur' }, tags: [{ day: TODAY, tag: 'calme' }], care: care({ attention: 'devance' }) }),
    ], TODAY);
    expect(facts.map((f) => f.kind)).toEqual(['complement', 'answer', 'care']);
  });
  it('jamais un fait porté par une seule personne, jamais un trait non dicible', () => {
    const facts = tableStoryFacts('me', [
      m('me', { tags: [{ day: TODAY, tag: 'calme' }], care: care({ rythme: 'a_son_heure', attention: 'repond', geste: 'un_peu_de_tout' }) }),
      m('a', { tags: [{ day: TODAY, tag: 'monde' }], care: care({ rythme: 'a_son_heure', attention: 'repond', geste: 'un_peu_de_tout' }) }),
    ], TODAY);
    expect(facts).toEqual([]);
  });
});

describe('seanceCityShare', () => {
  it('rien sous 50 réponses ou 10 pareilles ; arrondi vers le bas', async () => {
    const { seanceCityShare } = await import('./seance');
    expect(seanceCityShare(49, 40)).toBeNull();
    expect(seanceCityShare(200, 9)).toBeNull();
    expect(seanceCityShare(80, 42)).toBe(52);
    expect(seanceCityShare(3, 5)).toBeNull();
  });
});
