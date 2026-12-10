/**
 * Dépôts « Plans » en mémoire, sur `MemoryDb` : mêmes garanties que la base (20261208100000_plans) — unicité
 * `(source, source_ref)` des lieux et du code de partage, capacité et unicité d'une place (`plan_seat_take`),
 * écriture des confirmations par comparaison de `seats_version`, cascades de suppression (`MemoryDb.deleteProfile`).
 */
import { type Day, LAUNCH_CITIES } from '@blowy/domain';
import { type PlaceStatus, type SeatRole, type SeatStatus, foldText, isActiveSeat } from '@blowy/domain';
import type { MemoryDb } from '../../../persistence/memory-db';
import type {
  OpenCitiesRepository,
  OpenCityRecord,
  PlaceFilter,
  PlacePatch,
  PlacesRepository,
  PlanHelloRecord,
  PlanHellosRepository,
  PlanMessageRecord,
  PlanMessagesRepository,
  PlanPatch,
  PlanPlaceRecord,
  PlanRecord,
  PlanSeatPatch,
  PlanSeatRecord,
  PlanSeatsRepository,
  PlanShowingRecord,
  PlanShowingsRepository,
  PlansRepository,
  SeatTakeResult,
  TasteAnswerRecord,
  TasteAnswersRepository,
} from '../ports';

const copy = <T extends object>(o: T): T => ({ ...o });
const byName = (a: PlanPlaceRecord, b: PlanPlaceRecord): number => a.name.localeCompare(b.name, 'fr');
const byStart = (a: PlanRecord, b: PlanRecord): number => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id);

// ── Lieux ──────────────────────────────────────────────────────────────────
export class MemoryPlacesRepository implements PlacesRepository {
  constructor(private readonly db: MemoryDb) {}
  async add(place: PlanPlaceRecord): Promise<PlanPlaceRecord> {
    if (place.sourceRef !== null) {
      for (const p of this.db.planPlaces.values()) if (p.source === place.source && p.sourceRef === place.sourceRef) return copy(p);
    }
    this.db.planPlaces.set(place.id, copy(place));
    return copy(place);
  }
  async find(id: string): Promise<PlanPlaceRecord | null> {
    const p = this.db.planPlaces.get(id);
    return p ? copy(p) : null;
  }
  async findMany(ids: readonly string[]): Promise<PlanPlaceRecord[]> {
    return ids.flatMap((id) => {
      const p = this.db.planPlaces.get(id);
      return p ? [copy(p)] : [];
    });
  }
  async searchListed(cells: readonly string[], q: string | null, limit: number): Promise<PlanPlaceRecord[]> {
    const wanted = new Set(cells);
    const needle = q ? foldText(q).trim() : '';
    return [...this.db.planPlaces.values()]
      .filter((p) => p.status === 'listed' && wanted.has(p.cell) && (!needle || foldText(p.name).includes(needle)))
      .sort(byName)
      .slice(0, limit)
      .map(copy);
  }
  async listByZone(zoneId: string, status: PlaceStatus, limit: number): Promise<PlanPlaceRecord[]> {
    return [...this.db.planPlaces.values()]
      .filter((p) => p.zoneId === zoneId && p.status === status)
      .sort(byName)
      .slice(0, limit)
      .map(copy);
  }
  async review(ids: readonly string[], status: PlaceStatus, by: string, at: string): Promise<number> {
    let n = 0;
    for (const id of ids) {
      const p = this.db.planPlaces.get(id);
      if (!p) continue;
      this.db.planPlaces.set(id, { ...p, status, reviewedBy: by, reviewedAt: at });
      n += 1;
    }
    return n;
  }
  private matches(p: PlanPlaceRecord, f: PlaceFilter): boolean {
    return (!f.city || p.city === f.city) && (!f.departement || p.departement === f.departement) && (!f.kind || p.kind === f.kind);
  }
  async listFiltered(filter: PlaceFilter, status: PlaceStatus, q: string | null, limit: number): Promise<PlanPlaceRecord[]> {
    const needle = q ? foldText(q).trim() : '';
    return [...this.db.planPlaces.values()]
      .filter((p) => this.matches(p, filter) && p.status === status && (!needle || foldText(p.name).includes(needle)))
      .sort((a, b) => Number(b.source === 'suggestion') - Number(a.source === 'suggestion') || byName(a, b))
      .slice(0, limit)
      .map(copy);
  }
  async countFiltered(filter: PlaceFilter): Promise<Record<PlaceStatus, number>> {
    const out: Record<PlaceStatus, number> = { draft: 0, listed: 0, retired: 0 };
    for (const p of this.db.planPlaces.values()) if (this.matches(p, filter)) out[p.status] += 1;
    return out;
  }
  async listedPointsOfCity(city: string, limit: number): Promise<{ lat: number; lng: number; departement: string | null }[]> {
    return [...this.db.planPlaces.values()]
      .filter((p) => p.city === city && p.status === 'listed')
      .slice(0, limit)
      .map((p) => ({ lat: p.lat, lng: p.lng, departement: p.departement ?? null }));
  }
  async cityCandidates(limit: number): Promise<{ city: string; departement: string | null; listed: number; draft: number }[]> {
    const by = new Map<string, { city: string; departement: string | null; listed: number; draft: number }>();
    for (const p of this.db.planPlaces.values()) {
      const c = by.get(p.city) ?? { city: p.city, departement: p.departement ?? null, listed: 0, draft: 0 };
      if (p.status === 'listed') c.listed += 1;
      if (p.status === 'draft') c.draft += 1;
      by.set(p.city, c);
    }
    return [...by.values()].sort((a, b) => b.listed - a.listed || b.draft - a.draft || a.city.localeCompare(b.city)).slice(0, limit);
  }
  async update(id: string, patch: PlacePatch): Promise<PlanPlaceRecord | null> {
    const p = this.db.planPlaces.get(id);
    if (!p) return null;
    const next = { ...p, ...patch };
    this.db.planPlaces.set(id, next);
    return copy(next);
  }
  async countProposedSince(userId: string, since: string): Promise<number> {
    return [...this.db.planPlaces.values()].filter((p) => p.proposedBy === userId && p.createdAt >= since).length;
  }
  async proposeChecked(place: PlanPlaceRecord, since: string, max: number): Promise<'created' | 'limit'> {
    // Mémoire : le compte et l'écriture se font sans `await` entre eux (un seul fil d'exécution : ils ne se croisent pas).
    const by = place.proposedBy;
    if (!by || [...this.db.planPlaces.values()].filter((p) => p.proposedBy === by && p.createdAt >= since).length >= max) return 'limit';
    this.db.planPlaces.set(place.id, copy(place));
    return 'created';
  }
}

// ── Plans ──────────────────────────────────────────────────────────────────
export class MemoryPlansRepository implements PlansRepository {
  constructor(private readonly db: MemoryDb) {}
  private all(): PlanRecord[] {
    return [...this.db.plans.values()];
  }
  async create(plan: PlanRecord): Promise<void> {
    if (plan.shareCode !== null && this.all().some((p) => p.shareCode === plan.shareCode)) throw new Error('plans.share_code déjà pris');
    this.db.plans.set(plan.id, copy(plan));
  }
  async createChecked(plan: PlanRecord, since: string, expectPosed: number, expectActive: number): Promise<'created' | 'retry'> {
    const host = plan.hostId;
    if (!host) throw new Error('plan_create_checked : host_id manquant');
    const posed = this.all().filter((p) => p.hostId === host && p.createdAt >= since).length;
    const active = [...this.db.planSeats.values()].filter((s) => s.userId === host && isActiveSeat(s.status)).length;
    if (posed !== expectPosed || active !== expectActive) return 'retry';
    await this.create(plan);
    await new MemoryPlanSeatsRepository(this.db).take(plan.id, host, 'host', plan.createdAt);
    return 'created';
  }
  async find(id: string): Promise<PlanRecord | null> {
    const p = this.db.plans.get(id);
    return p ? copy(p) : null;
  }
  async findMany(ids: readonly string[]): Promise<PlanRecord[]> {
    return ids.flatMap((id) => {
      const p = this.db.plans.get(id);
      return p ? [copy(p)] : [];
    });
  }
  async listLive(cells: readonly string[], fromDay: string, toDay: string, limit: number): Promise<PlanRecord[]> {
    const wanted = new Set(cells);
    return this.all()
      .filter((p) => (p.status === 'open' || p.status === 'confirmed') && wanted.has(p.cell) && p.localDay >= fromDay && p.localDay <= toDay)
      .sort(byStart)
      .slice(0, limit)
      .map(copy);
  }
  async markAfterNotified(id: string, at: string): Promise<boolean> {
    const p = this.db.plans.get(id);
    if (!p || p.afterNotifiedAt) return false;
    this.db.plans.set(id, { ...p, afterNotifiedAt: at });
    return true;
  }
  async purgeOrphans(limit: number): Promise<number> {
    const seated = new Set([...this.db.planSeats.values()].map((s) => s.planId));
    const orphans = this.all()
      .filter((p) => p.hostId === null && !seated.has(p.id))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(0, limit);
    for (const p of orphans) this.forget(p.id);
    return orphans.length;
  }
  /** `delete from plans` : cascades, et `on delete set null` des liens et des signalements. */
  private forget(id: string): void {
    // Messages du chat d'abord lus : `reports.plan_message_id` passe à null avec eux (`on delete set null`).
    const messages = new Set(this.db.planMessages.filter((m) => m.planId === id).map((m) => m.id));
    this.db.deletePlan(id);
    for (const [k, l] of this.db.links) if (l.originPlanId === id) this.db.links.set(k, { ...l, originPlanId: null });
    for (const r of this.db.reports) {
      if (r.planId === id) r.planId = null;
      if (r.planMessageId && messages.has(r.planMessageId)) r.planMessageId = null;
    }
    for (const [k, b] of this.db.blocks) if (b.viaPlanId === id) this.db.blocks.set(k, { ...b, viaPlanId: null });
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    const old = this.all().filter((p) => p.localDay < day).slice(0, limit);
    for (const p of old) this.forget(p.id);
    return old.length;
  }
  async listByDays(fromDay: Day, toDay: Day, limit: number): Promise<PlanRecord[]> {
    return this.all()
      .filter((p) => p.localDay >= fromDay && p.localDay <= toDay && !p.reviewWorld)
      .slice(0, limit)
      .map(copy);
  }
  async listByZoneDays(zoneId: string, fromDay: Day, toDay: Day, limit: number): Promise<PlanRecord[]> {
    return this.all()
      .filter((p) => p.zoneId === zoneId && p.localDay >= fromDay && p.localDay <= toDay && p.status !== 'removed' && !p.reviewWorld)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(0, limit)
      .map(copy);
  }
  async listByHost(hostId: string, since: string): Promise<PlanRecord[]> {
    return this.all()
      .filter((p) => p.hostId === hostId && p.createdAt >= since)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(copy);
  }
  async update(id: string, patch: PlanPatch, expectStatus?: PlanRecord['status'], expectSeatsVersion?: number): Promise<boolean> {
    const p = this.db.plans.get(id);
    if (!p) return false;
    if (expectStatus !== undefined && p.status !== expectStatus) return false;
    if (expectSeatsVersion !== undefined && p.seatsVersion !== expectSeatsVersion) return false;
    this.db.plans.set(id, { ...p, ...patch });
    return true;
  }
  async listOpenStartingBefore(startsBefore: string, limit: number): Promise<PlanRecord[]> {
    return this.list((p) => p.status === 'open' && p.startsAt <= startsBefore, limit);
  }
  async listConfirmedStartedBefore(startedBefore: string, limit: number): Promise<PlanRecord[]> {
    return this.list((p) => p.status === 'confirmed' && p.startsAt <= startedBefore, limit);
  }
  async listAfterPending(startedBefore: string, limit: number): Promise<PlanRecord[]> {
    return this.list((p) => p.status === 'ended' && p.afterNotifiedAt === null && p.startsAt <= startedBefore, limit);
  }
  async listChatNotErased(startedBefore: string, limit: number): Promise<PlanRecord[]> {
    return this.list((p) => p.chatErasedAt === null && p.status !== 'open' && p.startsAt <= startedBefore, limit);
  }
  async listLiveWithoutHost(limit: number): Promise<PlanRecord[]> {
    return this.list((p) => p.hostId === null && (p.status === 'open' || p.status === 'confirmed'), limit);
  }
  async titleQueue(limit: number): Promise<PlanRecord[]> {
    return this.all()
      .filter((p) => p.titleReview === 'pending' && (p.status === 'open' || p.status === 'confirmed') && !p.reviewWorld)
      .sort((a, b) => Number(!!b.hiddenAt) - Number(!!a.hiddenAt) || b.titleRisk - a.titleRisk || a.createdAt.localeCompare(b.createdAt))
      .slice(0, limit)
      .map(copy);
  }
  async claimTitleAlerts(createdBefore: string | null, at: string): Promise<PlanRecord[]> {
    const out: PlanRecord[] = [];
    for (const p of this.all()) {
      if (p.titleReview !== 'pending' || (p.status !== 'open' && p.status !== 'confirmed') || p.titleAlertedAt) continue;
      if (createdBefore !== null && p.createdAt > createdBefore) continue;
      const next = { ...p, titleAlertedAt: at };
      this.db.plans.set(p.id, next);
      out.push(copy(next));
    }
    return out;
  }
  async setShareCode(id: string, code: string): Promise<boolean> {
    const p = this.db.plans.get(id);
    if (!p) return false;
    if (this.all().some((o) => o.shareCode === code && o.id !== id)) return false;
    this.db.plans.set(id, { ...p, shareCode: code });
    return true;
  }
  async findByShareCode(code: string): Promise<PlanRecord | null> {
    const p = this.all().find((o) => o.shareCode === code);
    return p ? copy(p) : null;
  }
  private list(keep: (p: PlanRecord) => boolean, limit: number): PlanRecord[] {
    return this.all().filter(keep).sort(byStart).slice(0, limit).map(copy);
  }
}

// ── Places à la tablée ─────────────────────────────────────────────────────
const seatKey = (planId: string, userId: string): string => `${planId}:${userId}`;
const byArrival = (a: PlanSeatRecord, b: PlanSeatRecord): number => a.joinedAt.localeCompare(b.joinedAt) || a.userId.localeCompare(b.userId);

export class MemoryPlanSeatsRepository implements PlanSeatsRepository {
  constructor(private readonly db: MemoryDb) {}
  private bump(planId: string): void {
    const p = this.db.plans.get(planId);
    if (p) this.db.plans.set(planId, { ...p, seatsVersion: p.seatsVersion + 1 });
  }
  async take(planId: string, userId: string, role: SeatRole, at: string): Promise<SeatTakeResult> {
    const plan = this.db.plans.get(planId);
    if (!plan) return 'missing';
    if (plan.status !== 'open' && plan.status !== 'confirmed') return 'closed';
    const existing = this.db.planSeats.get(seatKey(planId, userId));
    if (existing && isActiveSeat(existing.status)) return 'already';
    if (existing?.status === 'removed') return 'closed';
    const taken = [...this.db.planSeats.values()].filter((s) => s.planId === planId && isActiveSeat(s.status)).length;
    if (taken >= plan.capacity) return 'full';
    if (role === 'host' && userId !== plan.hostId) throw new Error('plan_seat_take : la place host est réservée à qui pose le plan');
    if (role === 'host' && !existing && [...this.db.planSeats.values()].some((s) => s.planId === planId && s.role === 'host'))
      throw new Error('plan_seats_one_host : une seule place de qui pose par plan');
    this.db.planSeats.set(
      seatKey(planId, userId),
      existing
        ? { ...existing, status: 'pending', joinedAt: at, leftAt: null }
        : { id: this.db.nextId(), planId, userId, role, status: 'pending', joinedAt: at, confirmedAt: null, leftAt: null, feeling: null, feelingAt: null, lastReadAt: null },
    );
    this.bump(planId);
    return 'taken';
  }
  async takeChecked(planId: string, userId: string, role: SeatRole, at: string, expectActive: number): Promise<SeatTakeResult | 'retry'> {
    const active = [...this.db.planSeats.values()].filter((s) => s.userId === userId && isActiveSeat(s.status)).length;
    if (active !== expectActive) return 'retry';
    return this.take(planId, userId, role, at);
  }
  async find(planId: string, userId: string): Promise<PlanSeatRecord | null> {
    const s = this.db.planSeats.get(seatKey(planId, userId));
    return s ? copy(s) : null;
  }
  async listForPlan(planId: string): Promise<PlanSeatRecord[]> {
    return this.listForPlans([planId]);
  }
  async listForPlans(planIds: readonly string[]): Promise<PlanSeatRecord[]> {
    const wanted = new Set(planIds);
    return [...this.db.planSeats.values()].filter((s) => wanted.has(s.planId)).sort(byArrival).map(copy);
  }
  async listForUser(userId: string, statuses: readonly SeatStatus[]): Promise<PlanSeatRecord[]> {
    return [...this.db.planSeats.values()]
      .filter((s) => s.userId === userId && statuses.includes(s.status))
      .sort(byArrival)
      .map(copy);
  }
  async update(planId: string, userId: string, patch: PlanSeatPatch): Promise<boolean> {
    const s = this.db.planSeats.get(seatKey(planId, userId));
    if (!s) return false;
    if (patch.status === 'confirmed') throw new Error('plan_seats : une confirmation ne s’écrit que par confirm()');
    // Comme `plan_seat_set` : un départ ou un retrait ne vaut que pour une place encore active.
    if ((patch.status === 'left' || patch.status === 'removed') && !isActiveSeat(s.status)) return false;
    this.db.planSeats.set(seatKey(planId, userId), { ...s, ...patch });
    if (patch.status !== undefined && patch.status !== s.status) this.bump(planId);
    return true;
  }
  async confirm(planId: string, userIds: readonly string[], at: string, expectVersion: number): Promise<boolean> {
    const plan = this.db.plans.get(planId);
    if (!plan || plan.seatsVersion !== expectVersion) return false;
    for (const userId of userIds) {
      const s = this.db.planSeats.get(seatKey(planId, userId));
      if (!s || !isActiveSeat(s.status)) continue;
      this.db.planSeats.set(seatKey(planId, userId), { ...s, status: 'confirmed', confirmedAt: s.confirmedAt ?? at });
    }
    this.bump(planId);
    return true;
  }
}

// ── Chat du plan ───────────────────────────────────────────────────────────
const newestFirst = (a: PlanMessageRecord, b: PlanMessageRecord): number => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);

export class MemoryPlanMessagesRepository implements PlanMessagesRepository {
  constructor(private readonly db: MemoryDb) {}
  async add(messages: readonly PlanMessageRecord[]): Promise<void> {
    for (const m of messages) this.db.planMessages.push({ ...m, eventVars: { ...m.eventVars } });
  }
  async find(id: string): Promise<PlanMessageRecord | null> {
    const m = this.db.planMessages.find((x) => x.id === id);
    return m ? copy(m) : null;
  }
  async page(planId: string, before: string | null, limit: number): Promise<PlanMessageRecord[]> {
    return this.db.planMessages
      .filter((m) => m.planId === planId && (before === null || m.createdAt < before))
      .sort(newestFirst)
      .slice(0, limit)
      .map(copy);
  }
  async latest(planIds: readonly string[]): Promise<Map<string, PlanMessageRecord>> {
    const out = new Map<string, PlanMessageRecord>();
    const wanted = new Set(planIds);
    for (const m of [...this.db.planMessages].sort(newestFirst)) if (wanted.has(m.planId) && !out.has(m.planId)) out.set(m.planId, copy(m));
    return out;
  }
  async countUnread(planId: string, userId: string, since: string | null, hidden: readonly string[] = []): Promise<number> {
    const skip = new Set(hidden);
    return this.db.planMessages.filter((m) => m.planId === planId && m.authorId !== userId && !(m.authorId && skip.has(m.authorId)) && (since === null || m.createdAt > since)).length;
  }
  async context(planId: string, messageId: string, around: number): Promise<PlanMessageRecord[]> {
    const thread = this.db.planMessages.filter((m) => m.planId === planId).sort((a, b) => -newestFirst(a, b));
    const i = thread.findIndex((m) => m.id === messageId);
    return i < 0 ? [] : thread.slice(Math.max(0, i - around), i + around + 1).map(copy);
  }
  async erase(planId: string): Promise<number> {
    const before = this.db.planMessages.length;
    for (let i = this.db.planMessages.length - 1; i >= 0; i--) if (this.db.planMessages[i]?.planId === planId) this.db.planMessages.splice(i, 1);
    return before - this.db.planMessages.length;
  }
}

// ── Bonjours du lendemain ──────────────────────────────────────────────────
const helloKey = (planId: string, from: string, to: string): string => `${planId}:${from}:${to}`;

export class MemoryPlanHellosRepository implements PlanHellosRepository {
  constructor(private readonly db: MemoryDb) {}
  async add(hello: PlanHelloRecord): Promise<{ mutual: boolean }> {
    const k = helloKey(hello.planId, hello.fromUser, hello.toUser);
    if (hello.fromUser === hello.toUser) throw new Error('plan_hellos_not_self');
    if (!this.db.planHellos.has(k)) this.db.planHellos.set(k, copy(hello));
    return { mutual: this.db.planHellos.has(helloKey(hello.planId, hello.toUser, hello.fromUser)) };
  }
  async listFrom(planId: string, fromUser: string): Promise<PlanHelloRecord[]> {
    return [...this.db.planHellos.values()].filter((h) => h.planId === planId && h.fromUser === fromUser).map(copy);
  }
  async purgeUnanswered(before: string): Promise<number> {
    let n = 0;
    for (const [k, h] of [...this.db.planHellos]) {
      if (h.createdAt >= before || this.db.planHellos.has(helloKey(h.planId, h.toUser, h.fromUser))) continue;
      this.db.planHellos.delete(k);
      n += 1;
    }
    return n;
  }
}

// ── Tournée ────────────────────────────────────────────────────────────────
export class MemoryPlanShowingsRepository implements PlanShowingsRepository {
  constructor(private readonly db: MemoryDb) {}
  async record(showing: PlanShowingRecord): Promise<void> {
    const k = `${showing.planId}:${showing.userId}`;
    const prev = this.db.planShowings.get(k);
    this.db.planShowings.set(
      k,
      prev
        ? { ...prev, featured: prev.featured || showing.featured, pushedAt: prev.pushedAt ?? showing.pushedAt }
        : copy(showing),
    );
  }
  async countForPlan(planId: string): Promise<number> {
    return [...this.db.planShowings.values()].filter((s) => s.planId === planId).length;
  }
  async listForUser(userId: string, since: string): Promise<PlanShowingRecord[]> {
    return [...this.db.planShowings.values()].filter((s) => s.userId === userId && s.shownAt >= since).map(copy);
  }
  async purgeBefore(before: string): Promise<number> {
    let n = 0;
    for (const [k, s] of [...this.db.planShowings])
      if (s.shownAt < before) {
        this.db.planShowings.delete(k);
        n += 1;
      }
    return n;
  }
}

// ── Les cinq questions ─────────────────────────────────────────────────────
export class MemoryTasteAnswersRepository implements TasteAnswersRepository {
  constructor(private readonly db: MemoryDb) {}
  async put(answers: readonly TasteAnswerRecord[]): Promise<void> {
    for (const a of answers) this.db.tasteAnswers.set(`${a.userId}:${a.questionId}`, copy(a));
  }
  async listForUser(userId: string): Promise<TasteAnswerRecord[]> {
    return [...this.db.tasteAnswers.values()].filter((a) => a.userId === userId).map(copy);
  }
  async listForUsers(userIds: readonly string[]): Promise<TasteAnswerRecord[]> {
    const ids = new Set(userIds);
    return [...this.db.tasteAnswers.values()].filter((a) => ids.has(a.userId)).map(copy);
  }
}

// ── Villes ouvertes ────────────────────────────────────────────────────────
export class MemoryOpenCitiesRepository implements OpenCitiesRepository {
  constructor(private readonly db: MemoryDb) {}
  async listAll(): Promise<OpenCityRecord[]> {
    return [...this.db.openCities.values()].map((c) => ({ ...c })).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }
  async find(id: string): Promise<OpenCityRecord | null> {
    const c = this.db.openCities.get(id);
    return c ? { ...c } : null;
  }
  async ensure(city: Omit<OpenCityRecord, 'open' | 'openedAt' | 'openedBy'>): Promise<OpenCityRecord> {
    if (!this.db.openCities.has(city.id)) this.db.openCities.set(city.id, { ...city, open: false, openedAt: null, openedBy: null });
    return { ...this.db.openCities.get(city.id)! };
  }
  async setOpen(id: string, open: boolean, by: string, at: string): Promise<OpenCityRecord | null> {
    const c = this.db.openCities.get(id);
    if (!c) return null;
    const next = { ...c, open, ...(open ? { openedAt: at, openedBy: by } : {}) };
    this.db.openCities.set(id, next);
    return { ...next };
  }
}
