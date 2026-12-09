/**
 * Modération des plans après coup (ADR 0001 §5), en mémoire : relecture du titre par l'IA (grave, doute, sans verdict),
 * masquage après deux signalements distincts, file « Titres à relire », « C’est bon » et « Retirer » (prévenus par
 * `plan_ended_early`, journal de l'équipe).
 */
import { randomUUID } from 'node:crypto';
import { type ApiClient, createAdminClient, createApiClient } from '@blowy/api-client';
import type { TastesAnswers } from '@blowy/contract';
import { type Gender, cellOf } from '@blowy/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { MemoryPusher } from '../src/integrations/push/memory-pusher';
import { PUSHER } from '../src/integrations/push/pusher';
import { PlanModeration } from '../src/modules/plans/application/plan-moderation';
import { PlanTitleAlerts } from '../src/modules/plans/application/plan-title-alerts';
import type { MemoryPlanTitleReviewer } from '../src/modules/plans/infrastructure/title-reviewers';
import type { PlacesRepository } from '../src/modules/plans/ports';
import { PLACES, PLAN_TITLE_REVIEWER } from '../src/modules/plans/tokens';
import type { MemoryDb } from '../src/persistence/memory-db';
import { Background } from '../src/shared/background';
import { MEMORY_DB } from '../src/shared/tokens';
import { type TestWorld, errorCode, onboardBody, startWorld, upload } from './helpers';

const PLANS_BUILD = 70;
const TASTES: TastesAnswers = { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' };
const BAR = randomUUID();
const ADMIN = 'ops@minimoa.app';

describe('Plans : modération après coup', () => {
  let w: TestWorld;
  let db: MemoryDb;
  let reviewer: MemoryPlanTitleReviewer;
  const settle = () => w.app.get(Background).settle();
  const admin = () => createAdminClient({ baseUrl: w.baseUrl, getToken: () => `test:${randomUUID()}:${ADMIN}` });
  const person = async (name: string, gender: Gender) => {
    const id = randomUUID();
    const api: ApiClient = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: PLANS_BUILD }) });
    await api.me.onboard(onboardBody({ displayName: name, gender, tastes: TASTES }));
    const ticket = await api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await api.me.setAvatar(ticket.path);
    const token = `ExponentPushToken[${name}-${id.slice(0, 6)}]`;
    await api.notifications.registerDevice({ token, platform: 'ios', timeZone: 'Europe/Paris' });
    return { id, api, token };
  };
  const pose = (api: ApiClient, time: string, title: string) => api.plans.pose({ title, day: 'tonight', time, placeId: BAR, capacity: 6 });
  const pushesTo = (token: string) => w.app.get<MemoryPusher>(PUSHER).outbox.filter((m) => m.to === token);

  beforeAll(async () => {
    w = await startWorld({ APP_IOS_PLANS_BUILD: String(PLANS_BUILD), ADMIN_EMAILS: ADMIN });
    db = w.app.get<MemoryDb>(MEMORY_DB);
    reviewer = w.app.get<MemoryPlanTitleReviewer>(PLAN_TITLE_REVIEWER);
    await w.app.get<PlacesRepository>(PLACES).add({
      id: BAR, zoneId: 'paris-3', city: 'paris', name: 'Le Petit Zinc', kind: 'bar', street: 'rue de Bretagne', lat: 48.8632, lng: 2.3622,
      cell: cellOf({ lat: 48.8632, lng: 2.3622 }), timezone: 'Europe/Paris', source: 'team', sourceRef: null, status: 'listed', reviewedAt: null, reviewedBy: null,
      createdAt: w.clock.now().toISOString(),
    });
  });
  afterAll(() => w.close());

  it('IA : grave → retiré, signalé, les places prévenues ; doute → le risque monte ; sans verdict → rien ne bouge', async () => {
    reviewer.verdicts.set('Soirée très spéciale', null);
    reviewer.verdicts.set('Un truc bizarre', { verdict: 'doubt' });
    reviewer.verdicts.set('Pique-nique au canal', null);
    const host = await person('Rose', 'femme');
    const guest = await person('Hugo', 'homme');
    // La pose n'attend pas la relecture : le plan existe tout de suite.
    const grave = await pose(host.api, '19:00', 'Soirée très spéciale');
    await settle();
    await guest.api.plans.join(grave.id);
    // L'IA répond plus tard (nouvel essai) : grave.
    reviewer.verdicts.set('Soirée très spéciale', { verdict: 'grave', label: 'SEXUAL' });
    await w.app.get(PlanModeration).reviewTitle(grave.id);
    expect(db.plans.get(grave.id)).toMatchObject({ status: 'removed', endReason: 'moderation', titleReview: 'removed' });
    expect(db.reports.at(-1)).toMatchObject({ planId: grave.id, targetUser: host.id, source: 'filter', reason: 'titre', category: 'sexual' });
    expect(pushesTo(guest.token).at(-1)).toMatchObject({ title: 'Ton plan n’aura pas lieu', body: 'Il a été retiré. D’autres plans t’attendent dans le quartier.' });
    expect(await errorCode((await person('Malo', 'homme')).api.plans.get(grave.id))).toBe('not_found');

    const other = await person('Agathe', 'femme');
    const doubt = await pose(other.api, '20:30', 'Un truc bizarre');
    await settle();
    expect(db.plans.get(doubt.id)).toMatchObject({ status: 'open', titleReview: 'pending', titleRisk: 60 });
    const none = await pose(guest.api, '21:30', 'Pique-nique au canal');
    await settle();
    expect(db.plans.get(none.id)).toMatchObject({ status: 'open', titleReview: 'pending', titleRisk: 0 });
    // La file : les plus risqués d'abord.
    const queue = await admin().planTitles('paris');
    expect(queue.items.findIndex((i) => i.id === doubt.id)).toBeLessThan(queue.items.findIndex((i) => i.id === none.id));
    expect(queue.items.some((i) => i.id === grave.id)).toBe(false);
  });

  it('deux signalements distincts (titre, lieu) → masqué, sauf pour qui pose et les places ; « C’est bon » le rend visible', async () => {
    const host = await person('Iris', 'femme');
    const guest = await person('Noé', 'homme');
    const p = await pose(host.api, '22:00', 'Jeux de société au comptoir');
    await guest.api.plans.join(p.id);
    const a = await person('Paul', 'homme');
    const b = await person('Lou', 'femme');
    const c = await person('Zoé', 'femme');
    await a.api.safety.report({ planId: p.id, reason: 'titre' });
    await a.api.safety.report({ planId: p.id, reason: 'lieu_non_public' });
    // Une seule personne, deux fois : rien.
    expect(db.plans.get(p.id)?.hiddenAt ?? null).toBeNull();
    await b.api.safety.report({ planId: p.id, reason: 'lieu_non_public' });
    expect(db.plans.get(p.id)?.hiddenAt).toBeTruthy();
    expect(await errorCode(c.api.plans.get(p.id))).toBe('not_found');
    expect((await c.api.plans.home()).plans.some((x) => x.id === p.id)).toBe(false);
    expect((await host.api.plans.get(p.id)).id).toBe(p.id);
    expect((await guest.api.plans.get(p.id)).id).toBe(p.id);
    const code = db.plans.get(p.id)!.shareCode!;
    expect((await fetch(`${w.baseUrl}/v1/public/plans/${code}`)).status).toBe(404);
    // Un signalement d'une autre nature (harcèlement) : il ne compte pas dans la file des titres et reste ouvert.
    await guest.api.safety.report({ planId: p.id, reason: 'harcelement' });
    // La file : le masqué en tête, avec ses signalements.
    const [first] = (await admin().planTitles()).items;
    expect(first).toMatchObject({ id: p.id, hidden: true, reports: 3 });
    await admin().decidePlanTitle(p.id, 'ok');
    expect(db.plans.get(p.id)).toMatchObject({ titleReview: 'ok', hiddenAt: null, titleReviewedBy: ADMIN });
    expect((await c.api.plans.get(p.id)).id).toBe(p.id);
    expect(db.auditLog.at(-1)).toMatchObject({ adminEmail: ADMIN, action: 'plan_title_ok', targetUserId: host.id });
    // Les signalements du plan sont clos, avec la résolution et le motif au journal.
    expect(db.auditLog.at(-1)?.reason).toMatch(/3 signalements clos$/);
    const ofPlan = db.reports.map((r, i) => ({ r, id: String(i + 1) })).filter((x) => x.r.planId === p.id && x.r.reason !== 'harcelement');
    expect(ofPlan.length).toBe(3);
    const other = db.reports.map((r, i) => ({ r, id: String(i + 1) })).find((x) => x.r.planId === p.id && x.r.reason === 'harcelement')!;
    expect(db.reportReviews.has(other.id)).toBe(false);
    for (const x of ofPlan) expect(db.reportReviews.get(x.id)).toMatchObject({ resolution: 'plan_title_ok', handledBy: ADMIN });
    const listed = (await admin().reports({ status: 'handled' })).items.find((i) => i.id === ofPlan[0]!.id);
    expect(listed?.resolution).toMatchObject({ action: 'dismiss', kind: 'plan_title_ok' });
    // Après « C’est bon », les anciens signalements ne masquent plus : il en faut deux nouveaux.
    await c.api.safety.report({ planId: p.id, reason: 'titre' });
    expect(db.plans.get(p.id)?.hiddenAt ?? null).toBeNull();
  });

  it('« Retirer » : plan retiré, chaque place prévenue (qui pose compris), journal', async () => {
    const host = await person('Elsa', 'femme');
    const guest = await person('Gabin', 'homme');
    const p = await pose(host.api, '20:00', 'Concert dans la cour');
    await guest.api.plans.join(p.id);
    await admin().decidePlanTitle(p.id, 'remove');
    expect(db.plans.get(p.id)).toMatchObject({ status: 'removed', endReason: 'moderation', titleReview: 'removed', titleReviewedBy: ADMIN });
    for (const who of [host, guest]) expect(pushesTo(who.token).at(-1)).toMatchObject({ body: 'Il a été retiré. D’autres plans t’attendent dans le quartier.' });
    expect(db.auditLog.at(-1)).toMatchObject({ action: 'plan_title_remove', targetUserId: host.id });
    // Réservé à l'équipe.
    const outsider = createAdminClient({ baseUrl: w.baseUrl, getToken: () => `test:${randomUUID()}:quelquun@exemple.fr` });
    expect(await errorCode(outsider.planTitles())).toBe('forbidden');
  });

  it('alerte de l’équipe : un titre qui attend depuis plus de 2 h, puis plus de 20 titres ; une fois par titre, sans titre dans l’e-mail', async () => {
    const alerts = w.app.get(PlanTitleAlerts);
    const host = await person('Nora', 'femme');
    const p = await pose(host.api, '22:30', 'Karaoké très secret');
    // Rien de nouveau ni d'ancien : pas d'alerte au-delà de ce que la file a déjà.
    for (const plan of db.plans.values()) if (plan.id !== p.id) db.plans.set(plan.id, { ...plan, titleAlertedAt: plan.titleAlertedAt ?? w.clock.now().toISOString() });
    expect(await alerts.runDue(w.clock.now())).toBe(0);
    db.plans.set(p.id, { ...db.plans.get(p.id)!, createdAt: new Date(w.clock.now().getTime() - 3 * 3_600_000).toISOString() });
    const before = w.outbox.length;
    expect(await alerts.runDue(w.clock.now())).toBe(1);
    const mail = w.outbox.at(-1)!;
    expect(mail).toMatchObject({ to: ADMIN, subject: '[Minimoa] Un titre de plan attend depuis plus de 2 h' });
    expect(JSON.stringify(mail)).not.toContain('Karaoké');
    expect(await alerts.runDue(w.clock.now())).toBe(0);
    expect(w.outbox.length).toBe(before + 1);
    // Plus de 20 en attente : une alerte pour les nouveaux.
    const base = db.plans.get(p.id)!;
    for (let i = 0; i < 21; i++) {
      const id = randomUUID();
      db.plans.set(id, { ...base, id, title: `Plan ${i}`, shareCode: null, titleAlertedAt: null, createdAt: w.clock.now().toISOString() });
    }
    expect(await alerts.runDue(w.clock.now())).toBe(21);
    expect(w.outbox.at(-1)?.subject).toMatch(/^\[Minimoa\] \d+ titres de plan à relire$/);
  });
});
