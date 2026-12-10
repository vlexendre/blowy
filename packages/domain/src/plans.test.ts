import { describe, expect, it } from 'vitest';
import {
  type MinTable,
  type MySeatOnPlan,
  PLACE_KINDS,
  type PlaceKind,
  type PlanStatus,
  type PosedPlan,
  type SeatGender,
  afterDueAt,
  canPose,
  canSit,
  canStillSit,
  canUseWomenOnly,
  genderChange,
  capacityAllowed,
  chatErasesAt,
  chatOpen,
  checkPlanTitle,
  confirmTable,
  confirmedSeats,
  consumesPoseQuota,
  distanceBand,
  isFull,
  isIndoorBusy,
  isProtected,
  isTasteChoice,
  localClock,
  minTable,
  nextPlanStatus,
  planEndsAt,
  planExpiresAt,
  planMoment,
  planSchedule,
  seatsTaken,
  tableOf,
  tastesDone,
  zonedTime,
} from './plans';
import { decideModeration, classifyText } from './moderation';

const PARIS = 'Europe/Paris';

// ── Table de vérité de la sécurité ───────────────────────────────────────────
// Notation : F femme · H homme · N non binaire · X « Je préfère ne pas le dire ». La première place est celle de qui
// pose (identifiant `<lettre>0`), les suivantes arrivent dans l'ordre (`<lettre><rang>`).
const G: Record<string, SeatGender> = { F: 'femme', H: 'homme', N: 'non_binaire', X: 'non_dit' };
function table(spec: string): { hostId: string; seats: { userId: string; gender: SeatGender }[] } {
  const seats = spec.split(' ').filter(Boolean).map((c, i) => ({ userId: `${c}${i}`, gender: G[c] as SeatGender }));
  return { hostId: seats[0]?.userId ?? 'personne', seats };
}
/** Places confirmées, dans la même notation (« H0 H2 »), ou « — » si rien n'est confirmé. */
function decide(spec: string, min: MinTable): string {
  const ids = confirmedSeats({ ...table(spec), minTable: min });
  return ids.length ? ids.join(' ') : '—';
}

const TRUTH: readonly (readonly [string, MinTable, string, string])[] = [
  // tablée, seuil, places confirmées attendues, pourquoi
  ['H', 2, '—', 'qui pose seul : rien'],
  ['H H', 2, 'H0 H1', 'deux hommes, lieu fermé avant 22 h : confirmé à 2'],
  ['H F', 2, '—', 'homme pose + femme arrive : personne'],
  ['H F H', 2, 'H0 H2', 'un 2e homme : les deux hommes confirmés, elle attend'],
  ['H F H F', 2, 'H0 F1 H2 F3', 'une 2e femme : tout le monde confirmé'],
  ['H F N', 2, 'H0 F1 N2', 'une personne non binaire compte comme 2e personne protégée'],
  ['H F H H H H', 2, 'H0 H2 H3 H4 H5', 'une femme seule face à cinq hommes attend toujours'],
  ['H F F H H H', 2, 'H0 F1 F2 H3 H4 H5', 'deux femmes : tablée complète confirmée'],
  ['F H', 2, '—', 'femme pose + homme : rien (jamais sans qui pose)'],
  ['F H H', 2, '—', 'femme pose + hommes : rien tant qu’une 2e personne protégée manque'],
  ['F H H F', 2, 'F0 H1 H2 F3', 'femme pose + hommes + une 2e femme : tout le monde'],
  ['F H H N', 2, 'F0 H1 H2 N3', 'femme pose + hommes + une personne non binaire : tout le monde'],
  ['F F', 2, 'F0 F1', 'deux femmes : confirmé à 2'],
  ['N N', 2, 'N0 N1', 'deux personnes non binaires : confirmé à 2'],
  ['F N', 2, 'F0 N1', 'femme et personne non binaire : confirmé à 2'],
  ['X F', 2, '—', 'lecture stricte : une femme seule face à « ne pas le dire » attend'],
  ['F X', 2, '—', 'femme pose face à « ne pas le dire » : rien'],
  ['X F X', 2, 'X0 X2', '« ne pas le dire » ne compte jamais comme 2e personne protégée'],
  ['F X X X', 2, '—', 'femme pose, que des « ne pas le dire » : rien'],
  ['X X', 2, 'X0 X1', 'deux « ne pas le dire » : confirmé (personne de protégé)'],
  ['H X', 2, 'H0 X1', 'homme et « ne pas le dire » : confirmé'],
  ['H F X', 2, 'H0 X2', 'la femme attend ; les deux autres sont confirmés'],
  ['N H', 2, '—', 'une personne non binaire seule face à un homme attend (et elle pose : rien)'],
  ['H N H', 2, 'H0 H2', 'une personne non binaire seule face à deux hommes attend'],
  // Seuil 3 : parc, place, marché, balade, ou début à 22 h et plus.
  ['H H', 3, '—', 'jamais à 2 dehors ou tard'],
  ['H H H', 3, 'H0 H1 H2', 'dès 3'],
  ['F F', 3, '—', 'deux femmes dehors ou tard : pas à 2'],
  ['F F H', 3, 'F0 F1 H2', 'deux femmes et un homme : confirmé à 3'],
  ['H F H', 3, '—', 'la femme attend, il reste 2 personnes : sous le seuil'],
  ['H F H H', 3, 'H0 H2 H3', 'la femme attend, trois hommes confirmés'],
  ['F F N', 3, 'F0 F1 N2', '« Entre filles » dehors : confirmé à 3'],
  ['X F X X', 3, 'X0 X2 X3', 'la femme attend face à trois « ne pas le dire »'],
  ['F', 3, '—', 'qui pose seul : rien'],
];

describe('plans · confirmedSeats : table de vérité de la sécurité', () => {
  it(`compte au moins 25 cas (${TRUTH.length})`, () => {
    expect(TRUTH.length).toBeGreaterThanOrEqual(25);
  });
  for (const [spec, min, expected, why] of TRUTH) {
    it(`[${spec}] seuil ${min} → ${expected} : ${why}`, () => {
      expect(decide(spec, min)).toBe(expected);
    });
  }

  it('tablée vide : rien', () => {
    expect(confirmedSeats({ hostId: 'h', minTable: 2, seats: [] })).toEqual([]);
  });
  it('qui pose absent de la tablée : rien, quelle que soit la tablée', () => {
    const seats = [
      { userId: 'a', gender: 'homme' as const },
      { userId: 'b', gender: 'homme' as const },
      { userId: 'c', gender: 'femme' as const },
      { userId: 'd', gender: 'femme' as const },
    ];
    expect(confirmedSeats({ hostId: 'absent', minTable: 2, seats })).toEqual([]);
  });
  it('une même personne comptée deux fois ne fait pas une tablée', () => {
    const seats = [
      { userId: 'h', gender: 'homme' as const },
      { userId: 'h', gender: 'homme' as const },
    ];
    expect(confirmedSeats({ hostId: 'h', minTable: 2, seats })).toEqual([]);
  });
  it('rend les places dans l’ordre d’arrivée', () => {
    expect(decide('H H F F H', 2)).toBe('H0 H1 F2 F3 H4');
  });
  it('ne rend que des identifiants (aucun genre, aucune raison)', () => {
    const out = confirmedSeats({ ...table('H F H'), minTable: 2 });
    expect(out.every((id) => typeof id === 'string')).toBe(true);
  });

  it('la soirée type de l’ADR, arrivée après arrivée', () => {
    expect(decide('H F', 2)).toBe('—');
    expect(decide('H F H', 2)).toBe('H0 H2');
    expect(decide('H F H F', 2)).toBe('H0 F1 H2 F3');
    expect(decide('H F H N', 2)).toBe('H0 F1 H2 N3');
  });
});

describe('plans · « Entre filles » et personnes protégées', () => {
  it('femmes et personnes non binaires seulement', () => {
    expect(isProtected('femme')).toBe(true);
    expect(isProtected('non_binaire')).toBe(true);
    expect(isProtected('homme')).toBe(false);
    expect(isProtected('non_dit')).toBe(false);
    expect(canUseWomenOnly('femme')).toBe(true);
    expect(canUseWomenOnly('non_binaire')).toBe(true);
    expect(canUseWomenOnly('homme')).toBe(false);
    expect(canUseWomenOnly('non_dit')).toBe(false);
  });
  it('« Entre filles » se confirme dès 2 en lieu fermé avant 22 h, dès 3 sinon', () => {
    expect(decide('F N', minTable('bar', 20))).toBe('F0 N1');
    expect(decide('F N', minTable('parc', 15))).toBe('—');
    expect(decide('F N F', minTable('parc', 15))).toBe('F0 N1 F2');
  });
});

describe('plans · minTable (lieu et heure)', () => {
  it('les sept lieux fermés et fréquentés : 2 avant 22 h', () => {
    for (const k of ['bar', 'bistrot', 'cafe', 'restaurant', 'cafe_jeux', 'cinema', 'musee'] as const) {
      expect(isIndoorBusy(k)).toBe(true);
      expect(minTable(k, 21)).toBe(2);
    }
  });
  it('22 h et plus : 3, même dans un bar', () => {
    expect(minTable('bar', 22)).toBe(3);
    expect(minTable('restaurant', 23)).toBe(3);
  });
  it('parc, place, marché, balade : jamais à 2', () => {
    for (const k of ['parc', 'place', 'marche', 'balade'] as const) {
      expect(isIndoorBusy(k)).toBe(false);
      expect(minTable(k, 10)).toBe(3);
    }
  });
  it('chaque type de lieu a une règle', () => {
    for (const k of PLACE_KINDS as readonly PlaceKind[]) expect([2, 3]).toContain(minTable(k, 12));
  });
});

describe('plans · une confirmation ne se retire jamais', () => {
  const s = (userId: string, gender: SeatGender, confirmed: boolean) => ({ userId, gender, confirmed });
  it('un départ qui laisse une femme seule face à un homme ne dé-confirme rien', () => {
    // Avant : H0 F1 H2 F3 confirmés. F3 et H2 partent.
    const d = confirmTable({ hostId: 'H0', minTable: 2, seats: [s('H0', 'homme', true), s('F1', 'femme', true)] });
    expect(d.confirmed).toEqual(['H0', 'F1']);
    expect(d.newlyConfirmed).toEqual([]);
    expect(d.waiting).toEqual([]);
  });
  it('une place confirmée reste confirmée même si la règle ne la confirmerait plus', () => {
    const d = confirmTable({ hostId: 'H0', minTable: 3, seats: [s('H0', 'homme', true), s('H1', 'homme', true)] });
    expect(d.confirmed).toEqual(['H0', 'H1']);
  });
  it('une nouvelle femme seule attend à une table d’hommes déjà confirmée', () => {
    const d = confirmTable({ hostId: 'H0', minTable: 2, seats: [s('H0', 'homme', true), s('H1', 'homme', true), s('F2', 'femme', false)] });
    expect(d.newlyConfirmed).toEqual([]);
    expect(d.waiting).toEqual(['F2']);
  });
  it('une 2e personne protégée arrive : les deux sont confirmées ensemble', () => {
    const d = confirmTable({
      hostId: 'H0',
      minTable: 2,
      seats: [s('H0', 'homme', true), s('H1', 'homme', true), s('F2', 'femme', false), s('N3', 'non_binaire', false)],
    });
    expect(d.newlyConfirmed).toEqual(['F2', 'N3']);
    expect(d.confirmed).toEqual(['H0', 'H1', 'F2', 'N3']);
  });
  it('femme qui pose déjà confirmée, sa voisine partie : un homme qui arrive attend', () => {
    const d = confirmTable({ hostId: 'F0', minTable: 2, seats: [s('F0', 'femme', true), s('H2', 'homme', false)] });
    expect(d.confirmed).toEqual(['F0']);
    expect(d.waiting).toEqual(['H2']);
  });
  for (const min of [2, 3] as const) {
    it(`homme pose + F1 confirmée, F2 partie, H2 arrive : H2 attend (seuil ${min})`, () => {
      const d = confirmTable({ hostId: 'H0', minTable: min, seats: [s('H0', 'homme', true), s('F1', 'femme', true), s('H2', 'homme', false)] });
      expect(d.newlyConfirmed).toEqual([]);
      expect(d.confirmed).toEqual(['H0', 'F1']);
      expect(d.waiting).toEqual(['H2']);
    });
    it(`… puis F3 arrive : H2 et F3 confirmés ensemble (seuil ${min})`, () => {
      const d = confirmTable({
        hostId: 'H0',
        minTable: min,
        seats: [s('H0', 'homme', true), s('F1', 'femme', true), s('H2', 'homme', false), s('F3', 'femme', false)],
      });
      expect(d.newlyConfirmed).toEqual(['H2', 'F3']);
      expect(d.confirmed).toEqual(['H0', 'F1', 'H2', 'F3']);
      expect(d.waiting).toEqual([]);
    });
    it(`même cas avec « Je préfère ne pas le dire » à la place de H2 (seuil ${min})`, () => {
      const alone = confirmTable({ hostId: 'H0', minTable: min, seats: [s('H0', 'homme', true), s('F1', 'femme', true), s('X2', 'non_dit', false)] });
      expect(alone.newlyConfirmed).toEqual([]);
      expect(alone.waiting).toEqual(['X2']);
      const two = confirmTable({
        hostId: 'H0',
        minTable: min,
        seats: [s('H0', 'homme', true), s('F1', 'femme', true), s('X2', 'non_dit', false), s('N3', 'non_binaire', false)],
      });
      expect(two.newlyConfirmed).toEqual(['X2', 'N3']);
    });
  }
  it('attaque de la complice : elle part, les amis de qui pose arrivent et attendent', () => {
    // H0 pose, la complice C1 s'assoit, la victime V2 arrive : deux personnes protégées, tout le monde est confirmé.
    const first = confirmTable({ hostId: 'H0', minTable: 2, seats: [s('H0', 'homme', true), s('C1', 'femme', false), s('V2', 'femme', false)] });
    expect(first.newlyConfirmed).toEqual(['C1', 'V2']);
    // La complice repart ; deux amis de H0 arrivent.
    const after = confirmTable({
      hostId: 'H0',
      minTable: 2,
      seats: [s('H0', 'homme', true), s('V2', 'femme', true), s('A3', 'homme', false), s('A4', 'homme', false)],
    });
    expect(after.newlyConfirmed).toEqual([]);
    expect(after.confirmed).toEqual(['H0', 'V2']);
    expect(after.waiting).toEqual(['A3', 'A4']);
  });
  it('une personne protégée seule mais encore en attente : la règle habituelle s’applique', () => {
    const d = confirmTable({ hostId: 'H0', minTable: 2, seats: [s('H0', 'homme', false), s('H1', 'homme', false), s('F2', 'femme', false)] });
    expect(d.newlyConfirmed).toEqual(['H0', 'H1']);
    expect(d.waiting).toEqual(['F2']);
  });
});

// ── Tablée, capacité ─────────────────────────────────────────────────────────
describe('plans · tablée et capacité', () => {
  const seat = (status: 'pending' | 'confirmed' | 'left' | 'removed', joinedAt: string) => ({ status, joinedAt });
  it('la tablée = places en attente et confirmées, par ordre d’arrivée', () => {
    const t = tableOf([seat('confirmed', '2026-12-07T18:02:00Z'), seat('left', '2026-12-07T18:00:00Z'), seat('pending', '2026-12-07T18:01:00Z')]);
    expect(t.map((x) => x.status)).toEqual(['pending', 'confirmed']);
  });
  it('une place en attente garde sa place dans le décompte', () => {
    const seats = [seat('confirmed', 'a'), seat('pending', 'b'), seat('left', 'c')];
    expect(seatsTaken(seats)).toBe(2);
    expect(isFull(2, seats)).toBe(true);
    expect(isFull(3, seats)).toBe(false);
  });
  it('capacité de 2 à 6, jamais sous le seuil du lieu', () => {
    expect(capacityAllowed(2, 2)).toBe(true);
    expect(capacityAllowed(6, 3)).toBe(true);
    expect(capacityAllowed(2, 3)).toBe(false);
    expect(capacityAllowed(1, 2)).toBe(false);
    expect(capacityAllowed(7, 2)).toBe(false);
    expect(capacityAllowed(2.5, 2)).toBe(false);
  });
});

// ── Fenêtres ─────────────────────────────────────────────────────────────────
// Lundi 7 décembre 2026 (hiver, UTC+1), jeudi 10, samedi 12, dimanche 13 ; jeudi 17 juin 2027 (été, UTC+2).
const at = (iso: string) => new Date(iso);
describe('plans · heure locale', () => {
  it('lit le jour, les minutes et le jour de la semaine dans le fuseau du lieu', () => {
    expect(localClock(at('2026-12-07T22:30:00Z'), PARIS)).toEqual({ day: '2026-12-07', minutes: 23 * 60 + 30, weekday: 0 });
    expect(localClock(at('2026-12-07T23:30:00Z'), PARIS)).toEqual({ day: '2026-12-08', minutes: 30, weekday: 1 });
  });
  it('convertit une heure locale en instant, hiver comme été', () => {
    expect(zonedTime('2026-12-07', 20 * 60, PARIS).toISOString()).toBe('2026-12-07T19:00:00.000Z');
    expect(zonedTime('2027-06-17', 20 * 60, PARIS).toISOString()).toBe('2027-06-17T18:00:00.000Z');
    expect(zonedTime('2027-03-28', 12 * 60, PARIS).toISOString()).toBe('2027-03-28T10:00:00.000Z');
  });
});

describe('plans · poser : fenêtres et avance', () => {
  const pose = (now: string, day: 'tonight' | 'saturday' | 'sunday', time: string) => planSchedule({ now: at(now), timeZone: PARIS, day, time });
  it('ce soir, de 17 h à 23 h 30', () => {
    expect(pose('2026-12-07T14:00:00Z', 'tonight', '20:00')).toEqual({ ok: true, localDay: '2026-12-07', startsAt: '2026-12-07T19:00:00.000Z', localStartMinutes: 1200 });
    expect(pose('2026-12-07T09:00:00Z', 'tonight', '17:00')).toMatchObject({ ok: true });
    expect(pose('2026-12-07T09:00:00Z', 'tonight', '23:30')).toMatchObject({ ok: true });
    expect(pose('2026-12-07T09:00:00Z', 'tonight', '16:59')).toEqual({ ok: false, reason: 'outside_window' });
    expect(pose('2026-12-07T09:00:00Z', 'tonight', '23:31')).toEqual({ ok: false, reason: 'outside_window' });
  });
  it('au moins 90 min d’avance', () => {
    // 19 h à Paris.
    expect(pose('2026-12-07T18:00:00Z', 'tonight', '20:29')).toEqual({ ok: false, reason: 'too_late' });
    expect(pose('2026-12-07T18:00:00Z', 'tonight', '20:30')).toMatchObject({ ok: true, startsAt: '2026-12-07T19:30:00.000Z' });
  });
  it('le week-end ne se pose pas avant jeudi', () => {
    expect(pose('2026-12-07T09:00:00Z', 'saturday', '10:00')).toEqual({ ok: false, reason: 'weekend_closed' });
    expect(pose('2026-12-09T09:00:00Z', 'sunday', '10:00')).toEqual({ ok: false, reason: 'weekend_closed' });
  });
  it('dès jeudi : samedi ou dimanche qui vient, de 9 h à 23 h 30', () => {
    expect(pose('2026-12-10T09:00:00Z', 'saturday', '10:00')).toMatchObject({ ok: true, localDay: '2026-12-12', startsAt: '2026-12-12T09:00:00.000Z' });
    expect(pose('2026-12-10T09:00:00Z', 'sunday', '13:00')).toMatchObject({ ok: true, localDay: '2026-12-13' });
    expect(pose('2026-12-10T09:00:00Z', 'saturday', '08:59')).toEqual({ ok: false, reason: 'outside_window' });
    expect(pose('2026-12-10T09:00:00Z', 'saturday', '09:00')).toMatchObject({ ok: true });
    expect(pose('2026-12-10T09:00:00Z', 'sunday', '23:45')).toEqual({ ok: false, reason: 'outside_window' });
  });
  it('le samedi : samedi (aujourd’hui) et dimanche ; le dimanche : dimanche seul', () => {
    expect(pose('2026-12-12T07:00:00Z', 'saturday', '11:00')).toMatchObject({ ok: true, localDay: '2026-12-12' });
    expect(pose('2026-12-12T07:00:00Z', 'sunday', '11:00')).toMatchObject({ ok: true, localDay: '2026-12-13' });
    expect(pose('2026-12-13T07:00:00Z', 'sunday', '11:00')).toMatchObject({ ok: true, localDay: '2026-12-13' });
    expect(pose('2026-12-13T07:00:00Z', 'saturday', '11:00')).toEqual({ ok: false, reason: 'weekend_closed' });
  });
  it('heure illisible', () => {
    expect(pose('2026-12-07T09:00:00Z', 'tonight', '25:00')).toEqual({ ok: false, reason: 'invalid_time' });
    expect(pose('2026-12-07T09:00:00Z', 'tonight', '8:00')).toEqual({ ok: false, reason: 'invalid_time' });
  });
  it('heure d’été', () => {
    expect(pose('2027-06-17T08:00:00Z', 'saturday', '15:00')).toMatchObject({ ok: true, localDay: '2027-06-19', startsAt: '2027-06-19T13:00:00.000Z' });
  });
});

describe('plans · moment, expiration, fin, chat', () => {
  const plan = (startsAt: string) => ({ startsAt, timezone: PARIS });
  it('ce soir ou ce week-end, déduit du jour courant', () => {
    expect(planMoment(plan('2026-12-07T19:00:00Z'), at('2026-12-07T10:00:00Z'))).toBe('tonight');
    expect(planMoment(plan('2026-12-12T19:00:00Z'), at('2026-12-10T10:00:00Z'))).toBe('weekend');
    expect(planMoment(plan('2026-12-12T19:00:00Z'), at('2026-12-12T10:00:00Z'))).toBe('tonight');
    expect(planMoment(plan('2026-12-12T09:00:00Z'), at('2026-12-12T07:00:00Z'))).toBe('weekend');
    expect(planMoment(plan('2026-12-07T19:00:00Z'), at('2026-12-08T10:00:00Z'))).toBeNull();
  });
  it('retiré 60 min avant, fini 3 h après', () => {
    expect(planExpiresAt('2026-12-07T19:00:00.000Z')).toBe('2026-12-07T18:00:00.000Z');
    expect(planEndsAt('2026-12-07T19:00:00.000Z')).toBe('2026-12-07T22:00:00.000Z');
  });
  it('on s’assoit jusqu’à l’heure du plan', () => {
    expect(canStillSit('2026-12-07T19:00:00Z', at('2026-12-07T18:59:59Z'))).toBe(true);
    expect(canStillSit('2026-12-07T19:00:00Z', at('2026-12-07T19:00:00Z'))).toBe(false);
  });
  it('le chat s’efface le lendemain à midi, heure du lieu ; « C’était comment ? » à 10 h', () => {
    expect(chatErasesAt('2026-12-07', PARIS)).toBe('2026-12-08T11:00:00.000Z');
    expect(chatErasesAt('2027-06-19', PARIS)).toBe('2027-06-20T10:00:00.000Z');
    expect(afterDueAt('2026-12-07', PARIS)).toBe('2026-12-08T09:00:00.000Z');
    expect(chatOpen('2026-12-07', PARIS, at('2026-12-08T10:59:59Z'))).toBe(true);
    expect(chatOpen('2026-12-07', PARIS, at('2026-12-08T11:00:00Z'))).toBe(false);
  });
});

// ── Transitions ──────────────────────────────────────────────────────────────
describe('plans · transitions de statut', () => {
  const start = '2026-12-07T19:00:00.000Z';
  const p = (status: PlanStatus) => ({ status, startsAt: start });
  const before = at('2026-12-07T17:00:00Z');
  const after = at('2026-12-07T19:30:00Z');
  it('open → confirmed quand la tablée devient confirmable', () => {
    expect(nextPlanStatus(p('open'), { kind: 'table', confirmable: true, confirmedActive: 2, now: before })).toEqual({ status: 'confirmed', endReason: null, changed: true });
    expect(nextPlanStatus(p('open'), { kind: 'table', confirmable: false, confirmedActive: 0, now: before })).toMatchObject({ status: 'open', changed: false });
  });
  it('open ne se confirme plus après l’heure', () => {
    expect(nextPlanStatus(p('open'), { kind: 'table', confirmable: true, confirmedActive: 2, now: after })).toMatchObject({ status: 'open', changed: false });
  });
  it('open → expired 60 min avant l’heure', () => {
    expect(nextPlanStatus(p('open'), { kind: 'tick', now: at('2026-12-07T17:59:59Z') })).toMatchObject({ status: 'open', changed: false });
    expect(nextPlanStatus(p('open'), { kind: 'tick', now: at('2026-12-07T18:00:00Z') })).toEqual({ status: 'expired', endReason: 'not_enough', changed: true });
  });
  it('confirmed → ended 3 h après l’heure', () => {
    expect(nextPlanStatus(p('confirmed'), { kind: 'tick', now: at('2026-12-07T21:59:59Z') })).toMatchObject({ status: 'confirmed', changed: false });
    expect(nextPlanStatus(p('confirmed'), { kind: 'tick', now: at('2026-12-07T22:00:00Z') })).toEqual({ status: 'ended', endReason: 'over', changed: true });
  });
  it('confirmed → cancelled si la tablée confirmée retombe sous 2 avant l’heure', () => {
    expect(nextPlanStatus(p('confirmed'), { kind: 'table', confirmable: false, confirmedActive: 1, now: before })).toEqual({ status: 'cancelled', endReason: 'table_dropped', changed: true });
    expect(nextPlanStatus(p('confirmed'), { kind: 'table', confirmable: false, confirmedActive: 2, now: before })).toMatchObject({ status: 'confirmed', changed: false });
    expect(nextPlanStatus(p('confirmed'), { kind: 'table', confirmable: false, confirmedActive: 1, now: after })).toMatchObject({ status: 'confirmed', changed: false });
  });
  it('qui pose annule ou disparaît : cancelled ; modération : removed', () => {
    for (const s of ['open', 'confirmed'] as const) {
      expect(nextPlanStatus(p(s), { kind: 'host_cancel' })).toEqual({ status: 'cancelled', endReason: 'host_cancelled', changed: true });
      expect(nextPlanStatus(p(s), { kind: 'host_gone' })).toEqual({ status: 'cancelled', endReason: 'host_gone', changed: true });
      expect(nextPlanStatus(p(s), { kind: 'moderation' })).toEqual({ status: 'removed', endReason: 'moderation', changed: true });
    }
  });
  it('les statuts terminaux ne bougent plus', () => {
    for (const s of ['ended', 'expired', 'cancelled', 'removed'] as const) {
      for (const t of [
        { kind: 'host_cancel' as const },
        { kind: 'moderation' as const },
        { kind: 'tick' as const, now: after },
        { kind: 'table' as const, confirmable: true, confirmedActive: 4, now: before },
      ])
        expect(nextPlanStatus(p(s), t)).toMatchObject({ status: s, changed: false });
    }
  });
});

// ── Quotas ───────────────────────────────────────────────────────────────────
describe('plans · quotas', () => {
  const posed = (posedOn: string, status: PlanStatus = 'confirmed', hadGuest = true): PosedPlan => ({ posedOn, status, hadGuest });
  it('gratuit : 1 plan posé par semaine, lundi → dimanche ; le prochain lundi', () => {
    expect(canPose({ plus: false, today: '2026-12-10', posed: [] })).toEqual({ allowed: true, nextOn: null });
    expect(canPose({ plus: false, today: '2026-12-10', posed: [posed('2026-12-07')] })).toEqual({ allowed: false, nextOn: '2026-12-14' });
    expect(canPose({ plus: false, today: '2026-12-13', posed: [posed('2026-12-07')] })).toEqual({ allowed: false, nextOn: '2026-12-14' });
    expect(canPose({ plus: false, today: '2026-12-14', posed: [posed('2026-12-07')] })).toEqual({ allowed: true, nextOn: null });
  });
  it('Minimoa+ : 1 par jour ; le prochain demain', () => {
    expect(canPose({ plus: true, today: '2026-12-10', posed: [posed('2026-12-10')] })).toEqual({ allowed: false, nextOn: '2026-12-11' });
    expect(canPose({ plus: true, today: '2026-12-10', posed: [posed('2026-12-09')] })).toEqual({ allowed: true, nextOn: null });
  });
  it('un plan expiré, ou annulé avant toute arrivée, ne consomme pas le quota', () => {
    expect(consumesPoseQuota({ status: 'expired', hadGuest: true })).toBe(false);
    expect(consumesPoseQuota({ status: 'cancelled', hadGuest: false })).toBe(false);
    expect(consumesPoseQuota({ status: 'cancelled', hadGuest: true })).toBe(true);
    expect(consumesPoseQuota({ status: 'removed', hadGuest: false })).toBe(true);
    expect(consumesPoseQuota({ status: 'open', hadGuest: false })).toBe(true);
    expect(canPose({ plus: false, today: '2026-12-10', posed: [posed('2026-12-07', 'expired'), posed('2026-12-08', 'cancelled', false)] })).toEqual({ allowed: true, nextOn: null });
  });

  const mine = (planId: string, startsAt: string, planStatus: PlanStatus = 'open', seatStatus: MySeatOnPlan['seatStatus'] = 'pending'): MySeatOnPlan => ({
    planId,
    localDay: localClock(at(startsAt), PARIS).day,
    startsAt,
    planStatus,
    seatStatus,
  });
  const target = { id: 'p', localDay: '2026-12-12', startsAt: '2026-12-12T20:00:00.000Z' };
  it('2 plans par jour de plan au plus, qui pose compris', () => {
    expect(canSit({ plan: target, mine: [mine('a', '2026-12-12T09:00:00.000Z')] })).toEqual({ allowed: true });
    expect(canSit({ plan: target, mine: [mine('a', '2026-12-12T09:00:00.000Z'), mine('b', '2026-12-12T13:00:00.000Z', 'confirmed', 'confirmed')] })).toEqual({
      allowed: false,
      reason: 'day_limit',
    });
  });
  it('jamais deux plans à moins de 2 h d’écart', () => {
    expect(canSit({ plan: target, mine: [mine('a', '2026-12-12T18:01:00.000Z')] })).toEqual({ allowed: false, reason: 'too_close' });
    expect(canSit({ plan: target, mine: [mine('a', '2026-12-12T18:00:00.000Z')] })).toEqual({ allowed: true });
  });
  it('ne comptent que les places actives de plans vivants ou finis', () => {
    const two = [mine('a', '2026-12-12T09:00:00.000Z', 'expired'), mine('b', '2026-12-12T12:00:00.000Z', 'open', 'left'), mine('c', '2026-12-12T15:00:00.000Z', 'cancelled')];
    expect(canSit({ plan: target, mine: two })).toEqual({ allowed: true });
    expect(canSit({ plan: target, mine: [mine('a', '2026-12-12T09:00:00.000Z', 'ended', 'confirmed'), mine('b', '2026-12-12T12:00:00.000Z')] })).toEqual({
      allowed: false,
      reason: 'day_limit',
    });
  });
  it('la place sur ce même plan ne compte pas', () => {
    expect(canSit({ plan: target, mine: [mine('p', target.startsAt, 'open', 'pending')] })).toEqual({ allowed: true });
  });
});

// ── Titres ───────────────────────────────────────────────────────────────────
describe('plans · titres', () => {
  const MAQUETTE = [
    'Qui pour refaire le monde (budget : 1 verre)',
    'Belote : on est mauvais et on l’assume',
    'Soupe à l’oignon à 23 h, c’est non négociable',
    'Babyfoot : viens perdre avec moi',
    'Ciné puis débat que personne n’a demandé',
    'Karaoké, zéro talent exigé',
    'Brocante : on n’achète rien (on achètera tout)',
    'Expo qu’on fera semblant de comprendre',
    'Pique-nique : chacun amène un truc orange',
    'Trouver le meilleur flan du 11e (étude sérieuse)',
    'Courir 5 km puis manger 5 croissants',
    'Marcher sans but précis mais avec conviction',
    'Club des gens qui ne finissent jamais leurs livres',
    'Dimanche soir, crêpes anti-cafard',
    'On apprend à jongler (personne ne sait)',
    'Les gens de Lyon, vous allez BIEN ???',
    'Quenelle ou pas quenelle : le grand débat',
    'Monter à Fourvière en se plaignant',
    'Apéro sur les quais, qui a un tire-bouchon ?',
    'Traboules : se perdre exprès',
  ];
  it('les titres du cahier passent', () => {
    for (const t of MAQUETTE) expect(checkPlanTitle(t), t).toEqual({ ok: true, title: t });
  });
  it('normalise les espaces', () => {
    expect(checkPlanTitle('  Belote\n  ce   soir ')).toEqual({ ok: true, title: 'Belote ce soir' });
  });
  it('3 à 60 caractères', () => {
    expect(checkPlanTitle('ab')).toEqual({ ok: false, reason: 'length' });
    expect(checkPlanTitle('   ')).toEqual({ ok: false, reason: 'length' });
    expect(checkPlanTitle('a'.repeat(60))).toMatchObject({ ok: true });
    expect(checkPlanTitle('é'.repeat(61))).toEqual({ ok: false, reason: 'length' });
  });
  const refused: readonly (readonly [string, string])[] = [
    ['Apéro 🍻 au canal', 'emoji'],
    ['Pétanque ☀ au parc', 'emoji'],
    ['Soirée crêpes chez moi', 'home'],
    ['Belote dans mon appart', 'home'],
    ['On finit bourrés', 'intoxication'],
    ['Open bar au bistrot', 'intoxication'],
    ['Un joint au parc', 'intoxication'],
    ['Rencard au musée', 'seduction'],
    ['Célibataires du 11e', 'seduction'],
    ['Premier date au ciné', 'seduction'],
    ['R3ncard au parc', 'seduction'],
    ['Je vends mes vinyles', 'sale'],
    ['Code promo au bar', 'sale'],
    ['Paie-moi par Lydia', 'sale'],
    ['Abonne-toi à ma chaîne', 'sale'],
    // Domicile (y compris formes collées ou espacées : égalité de mot, jamais sous-chaîne).
    ['Belote chez-moi', 'home'],
    ['Belote chezmoi', 'home'],
    ['Belote c h e z m o i', 'home'],
    ['Apéro monappart', 'home'],
    ['Apéro à l’appart', 'home'],
    ['Belote à mon hôtel', 'home'],
    ['Ma piaule ce soir', 'home'],
    ['Belote chez oim', 'home'],
    ['Soirée dans un airbnb', 'home'],
    ['Balade dans ma voiture', 'home'],
    // Drague.
    ['Le speeddating du jeudi', 'seduction'],
    ['Plan c u l au parc', 'content'],
    ['Rencontre Tinder en vrai', 'seduction'],
    ['Soirée sexy au bar', 'seduction'],
    ['Apéro, plus si affinités', 'seduction'],
    ['Plan à trois', 'seduction'],
    ['Cherche fille pour le ciné', 'seduction'],
    ['Recherche une femme sympa', 'seduction'],
    ['Cherche meufs pour bowling', 'seduction'],
    ['Cherche mec pour expo', 'seduction'],
    ['Recherche copine de balade', 'seduction'],
    ['Massage au parc', 'seduction'],
    ['Strip-tease au bar', 'seduction'],
    ['Trouver l’amour au musée', 'seduction'],
    ['Dîner en amoureux', 'seduction'],
    ['Date au ciné', 'seduction'],
    // Ciblage par genre (hors option « Entre filles »).
    ['Apéro : que des meufs', 'targeting'],
    ['Ciné, filles uniquement', 'targeting'],
    ['Brunch, pas de mecs', 'targeting'],
    ['Que des mecs au bar', 'targeting'],
    // Ivresse.
    ['On va picoler au canal', 'intoxication'],
    ['Tise au canal', 'intoxication'],
    ['Se mettre une race au bar', 'intoxication'],
    ['Bières à volonté', 'intoxication'],
    ['Belote pour les connasses', 'content'],
    ['Viens sur www.monsite.com', 'content'],
    ['Écris-moi au 06 12 34 56 78', 'content'],
    ['Ajoute mon insta', 'content'],
  ];
  for (const [t, reason] of refused) {
    it(`refuse « ${t} » (${reason})`, () => {
      expect(checkPlanTitle(t)).toEqual({ ok: false, reason });
    });
  }
  const allowed = [
    // « match » et « like » : mots du quotidien dans un titre (la liste de l'app ne vaut que pour ses propres textes).
    'Regarder le match au bar',
    'Match d’impro',
    "Match d'impro",
    'Tennis : qui pour un match ?',
    'Like a Rolling Stone, blind test',
    // Prix et mots du commerce sans sollicitation.
    'Ciné à 8 €',
    'Expo à 5 euros',
    'Atelier poterie 15 €',
    'Anciens de la promo 2015',
    'Tarif réduit au musée',
    'Vide-grenier : la grande vente',
    'Follow the leader',
    // « date » ailleurs qu'en tête.
    'Une date à retenir : la brocante',
  ];
  for (const t of allowed) {
    it(`accepte « ${t} »`, () => {
      expect(checkPlanTitle(t)).toEqual({ ok: true, title: t });
    });
  }
  it('« Entre filles » cochée : le titre peut la redire, pas cibler les hommes', () => {
    for (const t of ['Apéro : que des meufs', 'Ciné, filles uniquement', 'Brunch, pas de mecs'])
      expect(checkPlanTitle(t, 'fr', { womenOnly: true }), t).toEqual({ ok: true, title: t });
    expect(checkPlanTitle('Que des mecs au bar', 'fr', { womenOnly: true })).toEqual({ ok: false, reason: 'targeting' });
    expect(checkPlanTitle('Cherche fille pour le ciné', 'fr', { womenOnly: true })).toEqual({ ok: false, reason: 'seduction' });
  });
  it('le refus ne répète jamais le texte', () => {
    const r = checkPlanTitle('Soirée crêpes chez moi');
    expect(JSON.stringify(r)).not.toContain('crêpes');
  });
  it('surface « plan_title » : stricte comme un nom', () => {
    expect(decideModeration('plan_title', classifyText('Viens sur www.monsite.com')).outcome).toBe('block');
    expect(decideModeration('plan_title', classifyText('Belote ce soir')).outcome).toBe('allow');
  });
});

describe('plans · bandes de distance et questions', () => {
  it('dans ton quartier, à moins de 5 km, autour de toi', () => {
    expect(distanceBand(0.4)).toBe('quartier');
    expect(distanceBand(1.5)).toBe('quartier');
    expect(distanceBand(3)).toBe('moins_5km');
    expect(distanceBand(5)).toBe('autour');
  });
  it('les cinq questions, deux choix chacune', () => {
    expect(isTasteChoice('envie', 'verre')).toBe(true);
    expect(isTasteChoice('envie', 'tard')).toBe(false);
    expect(isTasteChoice('inconnue', 'verre')).toBe(false);
    expect(tastesDone(['envie', 'table', 'quartier', 'curiosite'])).toBe(false);
    expect(tastesDone(['envie', 'table', 'quartier', 'curiosite', 'fin'])).toBe(true);
  });
});

describe('plans · changer « Tu es »', () => {
  const now = new Date('2027-03-01T12:00:00Z');
  it('jamais avec une place en cours', () => {
    expect(genderChange({ setAt: null, now, seated: true })).toEqual({ allowed: false, reason: 'seated' });
  });
  it('une fois tous les 90 jours ; libre si jamais répondu', () => {
    expect(genderChange({ setAt: null, now, seated: false })).toEqual({ allowed: true });
    expect(genderChange({ setAt: '2027-01-15T12:00:00Z', now, seated: false })).toEqual({ allowed: false, reason: 'too_soon' });
    expect(genderChange({ setAt: '2026-12-01T12:00:00Z', now, seated: false })).toEqual({ allowed: true });
  });
  it('depuis « non_dit », un premier choix est libre (mais jamais assis)', () => {
    expect(genderChange({ setAt: '2027-02-28T12:00:00Z', now, seated: false, from: 'non_dit' })).toEqual({ allowed: true });
    expect(genderChange({ setAt: '2027-02-28T12:00:00Z', now, seated: true, from: 'non_dit' })).toEqual({ allowed: false, reason: 'seated' });
  });
});
