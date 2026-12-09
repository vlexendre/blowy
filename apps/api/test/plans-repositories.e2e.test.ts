/**
 * Plans, lot 0 (docs/adr/0001-plans.md §14) : dépôts en mémoire. Ils doivent tenir les mêmes garanties que la base
 * (20261208100000_plans) : capacité et unicité d'une place, confirmations écrites par comparaison de `seats_version`,
 * une confirmation jamais retirée, cascades de suppression, effacement réel du chat.
 */
import { type SeatGender, cellOf, confirmTable, minTable } from '@blowy/domain';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  MemoryPlacesRepository,
  MemoryPlanHellosRepository,
  MemoryPlanMessagesRepository,
  MemoryPlanSeatsRepository,
  MemoryPlanShowingsRepository,
  MemoryPlansRepository,
  MemoryTasteAnswersRepository,
} from '../src/modules/plans/infrastructure/memory-plans.repositories';
import type { PlanPlaceRecord, PlanRecord } from '../src/modules/plans/ports';
import { MemoryDb } from '../src/persistence/memory-db';

const T0 = '2026-12-07T15:00:00.000Z';
const at = (minutes: number): string => new Date(Date.parse(T0) + minutes * 60_000).toISOString();

const place = (over: Partial<PlanPlaceRecord> = {}): PlanPlaceRecord => ({
  id: 'place-1',
  zoneId: 'paris-3',
  city: 'paris',
  name: 'Le Petit Zinc',
  kind: 'bar',
  street: 'rue de Bretagne',
  lat: 48.8632,
  lng: 2.3622,
  cell: cellOf({ lat: 48.8632, lng: 2.3622 }),
  timezone: 'Europe/Paris',
  source: 'osm',
  sourceRef: 'node/1',
  status: 'listed',
  reviewedAt: null,
  reviewedBy: null,
  createdAt: T0,
  ...over,
});

const plan = (over: Partial<PlanRecord> = {}): PlanRecord => ({
  id: 'plan-1',
  hostId: 'camille',
  placeId: 'place-1',
  title: 'Qui pour refaire le monde (budget : 1 verre)',
  startsAt: '2026-12-07T19:00:00.000Z',
  localDay: '2026-12-07',
  timezone: 'Europe/Paris',
  capacity: 6,
  womenOnly: false,
  minTable: minTable('bar', 20),
  status: 'open',
  zoneId: 'paris-3',
  cell: cellOf({ lat: 48.8632, lng: 2.3622 }),
  endReason: null,
  seatsVersion: 0,
  titleReview: 'pending',
  titleRisk: 0,
  titleReviewedAt: null,
  titleReviewedBy: null,
  shareCode: null,
  confirmedAt: null,
  endedAt: null,
  afterNotifiedAt: null,
  chatErasedAt: null,
  tookPlace: null,
  reviewWorld: null,
  createdAt: T0,
  ...over,
});

describe('plans · dépôts en mémoire', () => {
  let db: MemoryDb;
  let places: MemoryPlacesRepository;
  let plans: MemoryPlansRepository;
  let seats: MemoryPlanSeatsRepository;
  let messages: MemoryPlanMessagesRepository;
  let hellos: MemoryPlanHellosRepository;
  let showings: MemoryPlanShowingsRepository;
  let tastes: MemoryTasteAnswersRepository;

  beforeEach(() => {
    db = new MemoryDb();
    places = new MemoryPlacesRepository(db);
    plans = new MemoryPlansRepository(db);
    seats = new MemoryPlanSeatsRepository(db);
    messages = new MemoryPlanMessagesRepository(db);
    hellos = new MemoryPlanHellosRepository(db);
    showings = new MemoryPlanShowingsRepository(db);
    tastes = new MemoryTasteAnswersRepository(db);
  });

  describe('lieux', () => {
    it('un import rejoué ne crée pas de doublon (source, source_ref)', async () => {
      await places.add(place());
      const again = await places.add(place({ id: 'place-2', name: 'Autre nom' }));
      expect(again.id).toBe('place-1');
      expect(db.planPlaces.size).toBe(1);
      await places.add(place({ id: 'place-3', sourceRef: null, source: 'team' }));
      await places.add(place({ id: 'place-4', sourceRef: null, source: 'team' }));
      expect(db.planPlaces.size).toBe(3);
    });
    it('seuls les lieux `listed` sont proposés, recherche sans accents ni casse', async () => {
      await places.add(place());
      await places.add(place({ id: 'place-2', sourceRef: 'node/2', name: 'Café Pas Pressé', kind: 'cafe', status: 'draft' }));
      const cell = place().cell;
      expect((await places.searchListed([cell], null, 10)).map((p) => p.id)).toEqual(['place-1']);
      expect(await places.searchListed([cell], 'presse', 10)).toEqual([]);
      await places.review(['place-2'], 'listed', 'equipe@minimoa.app', T0);
      expect((await places.searchListed([cell], 'PRESSE', 10)).map((p) => p.name)).toEqual(['Café Pas Pressé']);
      expect((await places.searchListed(['0:0'], null, 10)).length).toBe(0);
      expect((await places.find('place-2'))?.reviewedBy).toBe('equipe@minimoa.app');
    });
  });

  describe('places à la tablée', () => {
    beforeEach(async () => {
      await places.add(place());
      await plans.create(plan({ capacity: 3 }));
    });
    it('capacité et unicité, comme `plan_seat_take`', async () => {
      expect(await seats.take('plan-1', 'camille', 'host', at(0))).toBe('taken');
      expect(await seats.take('plan-1', 'camille', 'host', at(1))).toBe('already');
      expect(await seats.take('plan-1', 'sasha', 'guest', at(2))).toBe('taken');
      expect(await seats.take('plan-1', 'malo', 'guest', at(3))).toBe('taken');
      expect(await seats.take('plan-1', 'lea', 'guest', at(4))).toBe('full');
      expect(await seats.take('nope', 'lea', 'guest', at(4))).toBe('missing');
      expect((await plans.find('plan-1'))?.seatsVersion).toBe(3);
    });
    it('une place quittée se reprend (en attente) ; une place retirée, jamais', async () => {
      await seats.take('plan-1', 'camille', 'host', at(0));
      await seats.take('plan-1', 'sasha', 'guest', at(1));
      await seats.update('plan-1', 'sasha', { status: 'left', leftAt: at(2) });
      expect(await seats.take('plan-1', 'sasha', 'guest', at(3))).toBe('taken');
      expect((await seats.find('plan-1', 'sasha'))?.status).toBe('pending');
      await seats.update('plan-1', 'sasha', { status: 'removed' });
      expect(await seats.take('plan-1', 'sasha', 'guest', at(4))).toBe('closed');
    });
    it('un plan terminé ne prend plus personne', async () => {
      await plans.update('plan-1', { status: 'expired', endReason: 'not_enough' });
      expect(await seats.take('plan-1', 'sasha', 'guest', at(0))).toBe('closed');
    });
    it('une seule place de qui pose', async () => {
      await seats.take('plan-1', 'camille', 'host', at(0));
      await expect(seats.take('plan-1', 'sasha', 'host', at(1))).rejects.toThrow();
    });
    it('la place host est réservée à qui pose, comme `plan_seat_take`', async () => {
      await expect(seats.take('plan-1', 'sasha', 'host', at(0))).rejects.toThrow();
      expect(await seats.find('plan-1', 'sasha')).toBeNull();
    });
    it('chaque place a son id opaque (clé primaire), gardé quand la place est reprise', async () => {
      await seats.take('plan-1', 'camille', 'host', at(0));
      await seats.take('plan-1', 'sasha', 'guest', at(1));
      const first = await seats.find('plan-1', 'sasha');
      const host = await seats.find('plan-1', 'camille');
      expect(first?.id).toBeTruthy();
      expect(first?.id).not.toBe(host?.id);
      await seats.update('plan-1', 'sasha', { status: 'left', leftAt: at(2) });
      await seats.take('plan-1', 'sasha', 'guest', at(3));
      expect((await seats.find('plan-1', 'sasha'))?.id).toBe(first?.id);
    });
    it('une confirmation ne s’écrit que par confirm()', async () => {
      await seats.take('plan-1', 'camille', 'host', at(0));
      await expect(seats.update('plan-1', 'camille', { status: 'confirmed' })).rejects.toThrow();
    });
  });

  describe('tablée : domaine + dépôt (seats_version)', () => {
    const genders: Record<string, SeatGender> = { tom: 'homme', sasha: 'femme', malo: 'homme', lea: 'femme' };
    /** Ce que fera `PlanTable` au lot 1 : relire, décider (domaine), écrire par comparaison de version. */
    async function recompute(planId: string): Promise<boolean> {
      const p = await plans.find(planId);
      if (!p || !p.hostId) return false;
      const table = (await seats.listForPlan(planId)).filter((s) => s.status === 'pending' || s.status === 'confirmed');
      const decision = confirmTable({
        hostId: p.hostId,
        minTable: p.minTable,
        seats: table.map((s) => ({ userId: s.userId, gender: genders[s.userId] ?? 'non_dit', confirmed: s.status === 'confirmed' })),
      });
      return seats.confirm(planId, decision.newlyConfirmed, at(30), p.seatsVersion);
    }
    const status = async (userId: string) => (await seats.find('plan-1', userId))?.status;

    beforeEach(async () => {
      await places.add(place());
      await plans.create(plan({ hostId: 'tom' }));
      await seats.take('plan-1', 'tom', 'host', at(0));
    });

    it('homme pose, femme arrive : personne ; 2e homme : les hommes ; 2e femme : tout le monde', async () => {
      await seats.take('plan-1', 'sasha', 'guest', at(1));
      expect(await recompute('plan-1')).toBe(true);
      expect([await status('tom'), await status('sasha')]).toEqual(['pending', 'pending']);
      await seats.take('plan-1', 'malo', 'guest', at(2));
      await recompute('plan-1');
      expect([await status('tom'), await status('sasha'), await status('malo')]).toEqual(['confirmed', 'pending', 'confirmed']);
      await seats.take('plan-1', 'lea', 'guest', at(3));
      await recompute('plan-1');
      expect([await status('sasha'), await status('lea')]).toEqual(['confirmed', 'confirmed']);
    });
    it('écriture refusée si la tablée a bougé entre la lecture et l’écriture', async () => {
      await seats.take('plan-1', 'malo', 'guest', at(1));
      const read = (await plans.find('plan-1'))?.seatsVersion ?? -1;
      await seats.take('plan-1', 'sasha', 'guest', at(2));
      expect(await seats.confirm('plan-1', ['tom', 'malo'], at(3), read)).toBe(false);
      expect(await status('malo')).toBe('pending');
    });
    it('un départ ne dé-confirme personne ; `confirmedAt` reste', async () => {
      await seats.take('plan-1', 'malo', 'guest', at(1));
      await recompute('plan-1');
      const confirmedAt = (await seats.find('plan-1', 'tom'))?.confirmedAt;
      expect(confirmedAt).toBe(at(30));
      await seats.take('plan-1', 'sasha', 'guest', at(2));
      await seats.update('plan-1', 'malo', { status: 'left', leftAt: at(3) });
      await recompute('plan-1');
      expect(await status('tom')).toBe('confirmed');
      expect((await seats.find('plan-1', 'tom'))?.confirmedAt).toBe(confirmedAt);
      expect(await status('sasha')).toBe('pending');
      expect((await seats.find('plan-1', 'malo'))?.confirmedAt).toBe(confirmedAt);
    });
  });

  describe('plans : requêtes du minuteur et file des titres', () => {
    beforeEach(async () => {
      await places.add(place());
      await plans.create(plan({ id: 'a', startsAt: '2026-12-07T19:00:00.000Z' }));
      await plans.create(plan({ id: 'b', startsAt: '2026-12-07T21:00:00.000Z', status: 'confirmed', titleRisk: 40 }));
      await plans.create(plan({ id: 'c', startsAt: '2026-12-12T09:00:00.000Z', localDay: '2026-12-12', titleReview: 'ok' }));
    });
    it('plans vivants d’une zone, par heure', async () => {
      expect((await plans.listLive([place().cell], '2026-12-07', '2026-12-07', 10)).map((p) => p.id)).toEqual(['a', 'b']);
      expect((await plans.listLive([place().cell], '2026-12-07', '2026-12-13', 10)).map((p) => p.id)).toEqual(['a', 'b', 'c']);
    });
    it('retrait, fin, transition gardée par le statut', async () => {
      expect((await plans.listOpenStartingBefore('2026-12-07T19:00:00.000Z', 10)).map((p) => p.id)).toEqual(['a']);
      expect((await plans.listConfirmedStartedBefore('2026-12-07T21:00:00.000Z', 10)).map((p) => p.id)).toEqual(['b']);
      expect(await plans.update('a', { status: 'expired', endReason: 'not_enough' }, 'open')).toBe(true);
      expect(await plans.update('a', { status: 'cancelled' }, 'open')).toBe(false);
      expect((await plans.find('a'))?.status).toBe('expired');
    });
    it('file « Titres à relire » : les plus risqués d’abord', async () => {
      expect((await plans.titleQueue(10)).map((p) => p.id)).toEqual(['b', 'a']);
    });
    it('revue globale M5 : la file des titres ignore le monde de revue d’Apple', async () => {
      await plans.create(plan({ id: 'r', titleRisk: 90, reviewWorld: 'apple' }));
      expect((await plans.titleQueue(10)).map((p) => p.id)).toEqual(['b', 'a']);
    });
    it('revue globale M1 : « C’était comment ? » posé une seule fois (deux minuteurs n’envoient pas deux fois)', async () => {
      expect(await plans.markAfterNotified('a', at(10))).toBe(true);
      expect(await plans.markAfterNotified('a', at(11))).toBe(false);
      expect((await plans.find('a'))?.afterNotifiedAt).toBe(at(10));
    });
    it('revue globale I2 : conservation, plans supprimés avant le jour donné (places, chat, bonjours, tournée), par lots', async () => {
      await seats.take('a', 'camille', 'host', at(0));
      await messages.add([{ id: 'm1', planId: 'a', authorKind: 'user', authorId: 'camille', kind: 'text', body: 'Salut', event: null, eventVars: {}, createdAt: at(1) }]);
      db.blocks.set('x:y', { blocker: 'x', blocked: 'y', createdAt: at(2), viaPlan: true, viaPlanId: 'a', ref: 'r1' });
      db.reports.push({ reporter: 'x', targetUser: 'camille', linkId: null, planId: 'a', planMessageId: 'm1', reason: 'autre', details: null, createdAt: at(3) });
      expect(await plans.purgeBefore('2026-12-08', 1)).toBe(1);
      expect(await plans.purgeBefore('2026-12-08', 10)).toBe(1);
      expect(await plans.purgeBefore('2026-12-08', 10)).toBe(0);
      expect([...db.plans.keys()]).toEqual(['c']);
      expect([...db.planSeats.values()].some((x) => x.planId === 'a')).toBe(false);
      expect(db.planMessages.some((x) => x.planId === 'a')).toBe(false);
      // Comme la base : `on delete set null` du blocage et du signalement (plan et message du chat).
      expect(db.blocks.get('x:y')?.viaPlanId).toBeNull();
      expect(db.reports.at(-1)).toMatchObject({ planId: null, planMessageId: null });
    });
    it('ADR §11 : un plan sans qui pose ni aucune place est supprimé (jamais au-delà du dernier compte de la tablée)', async () => {
      await seats.take('b', 'sasha', 'guest', at(0));
      for (const id of ['a', 'b', 'c']) db.plans.set(id, { ...db.plans.get(id)!, hostId: null }); // comptes de qui pose supprimés
      await plans.create(plan({ id: 'd' }));
      // `a` et `c` : ni qui pose ni place ; `b` garde une place ; `d` garde qui pose.
      expect(await plans.purgeOrphans(1)).toBe(1);
      expect(await plans.purgeOrphans(10)).toBe(1);
      expect(await plans.purgeOrphans(10)).toBe(0);
      expect([...db.plans.keys()].sort()).toEqual(['b', 'd']);
    });
    it('code de partage unique', async () => {
      expect(await plans.setShareCode('a', 'ABC123')).toBe(true);
      expect(await plans.setShareCode('b', 'ABC123')).toBe(false);
      expect((await plans.findByShareCode('ABC123'))?.id).toBe('a');
    });
  });

  describe('chat, bonjours, tournée, questions', () => {
    beforeEach(async () => {
      await places.add(place());
      await plans.create(plan());
    });
    it('le chat s’efface vraiment (lignes supprimées)', async () => {
      await messages.add([
        { id: 'm1', planId: 'plan-1', authorKind: 'user', authorId: 'camille', kind: 'text', body: 'Écharpe jaune moutarde.', event: null, eventVars: {}, createdAt: at(1) },
        { id: 'm2', planId: 'plan-1', authorKind: 'system', authorId: null, kind: 'event', body: null, event: 'seat_joined', eventVars: { name: 'Tom' }, createdAt: at(2) },
        { id: 'm3', planId: 'plan-1', authorKind: 'user', authorId: 'malo', kind: 'text', body: 'Vous n’êtes pas prêts.', event: null, eventVars: {}, createdAt: at(3) },
      ]);
      expect((await messages.page('plan-1', null, 2)).map((m) => m.id)).toEqual(['m3', 'm2']);
      expect((await messages.page('plan-1', at(2), 10)).map((m) => m.id)).toEqual(['m1']);
      expect(await messages.countUnread('plan-1', 'camille', at(1))).toBe(2);
      expect((await messages.context('plan-1', 'm2', 1)).map((m) => m.id)).toEqual(['m1', 'm2', 'm3']);
      expect((await messages.latest(['plan-1'])).get('plan-1')?.id).toBe('m3');
      expect(await messages.erase('plan-1')).toBe(3);
      expect(db.planMessages).toEqual([]);
    });
    it('bonjours : mutuels, jamais vus par l’autre, ménage des sans-réponse', async () => {
      expect(await hellos.add({ planId: 'plan-1', fromUser: 'alex', toUser: 'sasha', createdAt: at(0) })).toEqual({ mutual: false });
      expect(await hellos.add({ planId: 'plan-1', fromUser: 'alex', toUser: 'malo', createdAt: at(0) })).toEqual({ mutual: false });
      expect(await hellos.add({ planId: 'plan-1', fromUser: 'sasha', toUser: 'alex', createdAt: at(5) })).toEqual({ mutual: true });
      expect((await hellos.listFrom('plan-1', 'sasha')).map((h) => h.toUser)).toEqual(['alex']);
      expect(await hellos.purgeUnanswered(at(10))).toBe(1);
      expect(db.planHellos.size).toBe(2);
    });
    it('tournée : une ligne par personne, purge à 30 jours', async () => {
      await showings.record({ planId: 'plan-1', userId: 'nora', featured: false, shownAt: at(0), pushedAt: null });
      await showings.record({ planId: 'plan-1', userId: 'nora', featured: true, shownAt: at(5), pushedAt: at(5) });
      await showings.record({ planId: 'plan-1', userId: 'ines', featured: false, shownAt: at(6), pushedAt: null });
      expect(await showings.countForPlan('plan-1')).toBe(2);
      expect((await showings.listForUser('nora', T0))[0]).toMatchObject({ featured: true, shownAt: at(0), pushedAt: at(5) });
      expect(await showings.purgeBefore(at(1))).toBe(1);
    });
    it('questions : une réponse par personne et question', async () => {
      await tastes.put([
        { userId: 'alex', questionId: 'envie', choice: 'verre', source: 'onboarding', answeredOn: '2026-12-07' },
        { userId: 'alex', questionId: 'table', choice: 'ecoute', source: 'onboarding', answeredOn: '2026-12-07' },
      ]);
      await tastes.put([{ userId: 'alex', questionId: 'envie', choice: 'activite', source: 'daily', answeredOn: '2026-12-08' }]);
      const mine = await tastes.listForUser('alex');
      expect(mine.length).toBe(2);
      expect(mine.find((a) => a.questionId === 'envie')?.choice).toBe('activite');
    });
  });

  describe('suppression de compte (cascades)', () => {
    beforeEach(async () => {
      await places.add(place());
      await plans.create(plan());
      await seats.take('plan-1', 'camille', 'host', at(0));
      await seats.take('plan-1', 'sasha', 'guest', at(1));
      await messages.add([{ id: 'm1', planId: 'plan-1', authorKind: 'user', authorId: 'sasha', kind: 'text', body: 'Salut', event: null, eventVars: {}, createdAt: at(2) }]);
      await hellos.add({ planId: 'plan-1', fromUser: 'sasha', toUser: 'camille', createdAt: at(3) });
      await showings.record({ planId: 'plan-1', userId: 'sasha', featured: false, shownAt: at(0), pushedAt: null });
      await tastes.put([{ userId: 'sasha', questionId: 'envie', choice: 'verre', source: 'onboarding', answeredOn: '2026-12-07' }]);
    });
    it('une personne supprimée part de la tablée ; ses messages restent sans auteur', async () => {
      db.deleteProfile('sasha');
      expect(await seats.find('plan-1', 'sasha')).toBeNull();
      expect(db.planMessages[0]?.authorId).toBeNull();
      expect(db.planHellos.size).toBe(0);
      expect(db.planShowings.size).toBe(0);
      expect(await tastes.listForUser('sasha')).toEqual([]);
    });
    it('qui pose supprimé : le plan reste, sans hôte, pour que le minuteur l’annule', async () => {
      db.deleteProfile('camille');
      expect((await plans.find('plan-1'))?.hostId).toBeNull();
      expect((await plans.listLiveWithoutHost(10)).map((p) => p.id)).toEqual(['plan-1']);
    });
    it('plans d’exemple du compte de revue : partent avec lui', async () => {
      await plans.create(plan({ id: 'plan-revue', reviewWorld: 'revue' }));
      await seats.take('plan-revue', 'camille', 'host', at(0));
      db.deleteUser('revue');
      expect(await plans.find('plan-revue')).toBeNull();
      expect(await seats.listForPlan('plan-revue')).toEqual([]);
      expect(await plans.find('plan-1')).not.toBeNull();
    });
  });
});
