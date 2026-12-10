/**
 * Dépôts « Plans » sur Supabase (migrations 20261208100000_plans et 20261209100100_plans_table). La base garantit la
 * capacité et l'unicité d'une place (`plan_seat_take`), les confirmations à version égale (`plan_seats_confirm`), les
 * départs et retraits qui montent la version (`plan_seat_set`), l'unicité du code de partage et de `(source, source_ref)`.
 */
import type { Day } from '@blowy/domain';
import { type PlaceStatus, type SeatRole, type SeatStatus, foldText } from '@blowy/domain';
import type { Database, Db, Json } from '../../../persistence/database.types';
import { check, iso, isoOrNull, isUniqueViolation, readAll } from '../../../persistence/supabase';
import {
  type OpenCitiesRepository,
  type OpenCityRecord,
  type PlaceFilter,
  type PlacePatch,
  type PlacesRepository,
  type PlanHelloRecord,
  type PlanHellosRepository,
  type PlanMessageRecord,
  type PlanMessagesRepository,
  type PlanPatch,
  type PlanPlaceRecord,
  type PlanRecord,
  type PlanSeatPatch,
  type PlanSeatRecord,
  type PlanSeatsRepository,
  type PlanShowingRecord,
  type PlanShowingsRepository,
  type PlansRepository,
  SEAT_TAKE_RESULTS,
  type SeatTakeResult,
  type TasteAnswerRecord,
  type TasteAnswersRepository,
} from '../ports';

type Tables = Database['public']['Tables'];
type PlaceRow = Tables['places']['Row'];
type PlanRow = Tables['plans']['Row'];
type SeatRow = Tables['plan_seats']['Row'];
type MessageRow = Tables['plan_messages']['Row'];
type HelloRow = Tables['plan_hellos']['Row'];
type ShowingRow = Tables['plan_showings']['Row'];
type TasteRow = Tables['taste_answers']['Row'];

/** Bornes des lectures « en lot » (cellules d'une ville, plans d'une page). */
const IN_CHUNK = 200;
/** Lieux d'une recherche lus avant le filtre sans accents (le nom se plie dans l'API). */
const SEARCH_SCAN = 600;

const chunks = <T>(items: readonly T[], size = IN_CHUNK): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

// ── Lieux ──────────────────────────────────────────────────────────────────
const placeFromRow = (r: PlaceRow): PlanPlaceRecord => ({
  id: r.id,
  zoneId: r.zone_id,
  city: r.city,
  departement: r.departement ?? null,
  name: r.name,
  kind: r.kind,
  street: r.street,
  lat: r.lat,
  lng: r.lng,
  cell: r.cell,
  timezone: r.timezone,
  source: r.source,
  sourceRef: r.source_ref,
  status: r.status,
  reviewedAt: isoOrNull(r.reviewed_at),
  reviewedBy: r.reviewed_by,
  createdAt: iso(r.created_at),
  proposedBy: r.proposed_by ?? null,
  note: r.note ?? null,
});

export class SupabasePlacesRepository implements PlacesRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('places');
  }
  async add(p: PlanPlaceRecord): Promise<PlanPlaceRecord> {
    const { data, error } = await this.table
      .insert({
        id: p.id,
        zone_id: p.zoneId,
        city: p.city,
        name: p.name,
        kind: p.kind,
        street: p.street,
        lat: p.lat,
        lng: p.lng,
        cell: p.cell,
        timezone: p.timezone,
        source: p.source,
        source_ref: p.sourceRef,
        status: p.status,
        reviewed_at: p.reviewedAt,
        reviewed_by: p.reviewedBy,
        created_at: p.createdAt,
        proposed_by: p.proposedBy ?? null,
        note: p.note ?? null,
        departement: p.departement ?? null,
      })
      .select('*')
      .maybeSingle();
    if (isUniqueViolation(error) && p.sourceRef !== null) {
      const existing = await this.table.select('*').eq('source', p.source).eq('source_ref', p.sourceRef).maybeSingle();
      check(existing.error, 'places.add (existant)');
      if (existing.data) return placeFromRow(existing.data);
    }
    check(error, 'places.add');
    return data ? placeFromRow(data) : p;
  }
  async find(id: string): Promise<PlanPlaceRecord | null> {
    const { data, error } = await this.table.select('*').eq('id', id).maybeSingle();
    check(error, 'places.find');
    return data ? placeFromRow(data) : null;
  }
  async findMany(ids: readonly string[]): Promise<PlanPlaceRecord[]> {
    const out: PlanPlaceRecord[] = [];
    for (const part of chunks([...new Set(ids)])) {
      const { data, error } = await this.table.select('*').in('id', part);
      check(error, 'places.findMany');
      out.push(...(data ?? []).map(placeFromRow));
    }
    return out;
  }
  async searchListed(cells: readonly string[], q: string | null, limit: number): Promise<PlanPlaceRecord[]> {
    const needle = q ? foldText(q).trim() : '';
    const found: PlanPlaceRecord[] = [];
    for (const part of chunks([...new Set(cells)])) {
      const { data, error } = await this.table.select('*').eq('status', 'listed').in('cell', part).order('name').limit(SEARCH_SCAN);
      check(error, 'places.searchListed');
      found.push(...(data ?? []).map(placeFromRow));
    }
    return found
      .filter((p) => !needle || foldText(p.name).includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
      .slice(0, limit);
  }
  async listByZone(zoneId: string, status: PlaceStatus, limit: number): Promise<PlanPlaceRecord[]> {
    const { data, error } = await this.table.select('*').eq('zone_id', zoneId).eq('status', status).order('name').limit(limit);
    check(error, 'places.listByZone');
    return (data ?? []).map(placeFromRow);
  }
  async review(ids: readonly string[], status: PlaceStatus, by: string, at: string): Promise<number> {
    let n = 0;
    for (const part of chunks([...new Set(ids)])) {
      const { data, error } = await this.table.update({ status, reviewed_by: by, reviewed_at: at }).in('id', part).select('id');
      check(error, 'places.review');
      n += data?.length ?? 0;
    }
    return n;
  }
  private filtered(f: PlaceFilter) {
    let query = this.table.select('*');
    if (f.city) query = query.eq('city', f.city);
    if (f.departement) query = query.eq('departement', f.departement);
    if (f.kind) query = query.eq('kind', f.kind);
    return query;
  }
  async listFiltered(filter: PlaceFilter, status: PlaceStatus, q: string | null, limit: number): Promise<PlanPlaceRecord[]> {
    // Index places_city_status_idx (city, status, created_at) ou places_departement_status_idx.
    let query = this.filtered(filter).eq('status', status);
    if (q && q.trim()) query = query.ilike('name', `%${q.trim().replace(/[%_\\]/g, '')}%`);
    const { data, error } = await query.order('created_at', { ascending: false }).limit(Math.min(limit * 3, 3000));
    check(error, 'places.listFiltered');
    return (data ?? [])
      .map(placeFromRow)
      .sort((a, b) => Number(b.source === 'suggestion') - Number(a.source === 'suggestion') || a.name.localeCompare(b.name, 'fr'))
      .slice(0, limit);
  }
  async countFiltered(filter: PlaceFilter): Promise<Record<PlaceStatus, number>> {
    const out: Record<PlaceStatus, number> = { draft: 0, listed: 0, retired: 0 };
    for (const status of ['draft', 'listed', 'retired'] as const) {
      let query = this.table.select('id', { count: 'exact', head: true }).eq('status', status);
      if (filter.city) query = query.eq('city', filter.city);
      if (filter.departement) query = query.eq('departement', filter.departement);
      if (filter.kind) query = query.eq('kind', filter.kind);
      const { count, error } = await query;
      check(error, 'places.countFiltered');
      out[status] = count ?? 0;
    }
    return out;
  }
  async listedPointsOfCity(city: string, limit: number): Promise<{ lat: number; lng: number; departement: string | null }[]> {
    const { data, error } = await this.table.select('lat, lng, departement').eq('city', city).eq('status', 'listed').limit(Math.min(limit, 1000));
    check(error, 'places.listedPointsOfCity');
    return (data ?? []).map((r) => ({ lat: r.lat, lng: r.lng, departement: r.departement ?? null }));
  }
  async cityCandidates(limit: number): Promise<{ city: string; departement: string | null; listed: number; draft: number }[]> {
    const { data, error } = await this.client.rpc('places_city_counts', { p_limit: limit });
    check(error, 'places_city_counts');
    const rows = (Array.isArray(data) ? data : []) as { city: string; departement: string | null; listed: number; draft: number }[];
    return rows.map((r) => ({ city: r.city, departement: r.departement ?? null, listed: Number(r.listed), draft: Number(r.draft) }));
  }
  async update(id: string, patch: PlacePatch): Promise<PlanPlaceRecord | null> {
    const row: Partial<PlaceRow> = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.kind !== undefined) row.kind = patch.kind;
    if (patch.street !== undefined) row.street = patch.street;
    const { data, error } = await this.table.update(row).eq('id', id).select('*').maybeSingle();
    check(error, 'places.update');
    return data ? placeFromRow(data) : null;
  }
  async proposeChecked(p: PlanPlaceRecord, since: string, max: number): Promise<'created' | 'limit'> {
    const { data, error } = await this.client.rpc('place_propose_checked', {
      p_place: { id: p.id, zone_id: p.zoneId, city: p.city, departement: p.departement ?? null, name: p.name, kind: p.kind, street: p.street, lat: p.lat, lng: p.lng, cell: p.cell, timezone: p.timezone, proposed_by: p.proposedBy ?? null, note: p.note ?? null, created_at: p.createdAt },
      p_since: since,
      p_max: max,
    });
    check(error, 'place_propose_checked');
    return data === 'created' ? 'created' : 'limit';
  }
  async countProposedSince(userId: string, since: string): Promise<number> {
    const { count, error } = await this.table.select('id', { count: 'exact', head: true }).eq('proposed_by', userId).gte('created_at', since);
    check(error, 'places.countProposedSince');
    return count ?? 0;
  }
}

// ── Plans ──────────────────────────────────────────────────────────────────
const planFromRow = (r: PlanRow): PlanRecord => ({
  id: r.id,
  hostId: r.host_id,
  placeId: r.place_id,
  zoneId: r.zone_id,
  cell: r.cell,
  title: r.title,
  startsAt: iso(r.starts_at),
  localDay: r.local_day,
  timezone: r.timezone,
  capacity: r.capacity,
  womenOnly: r.women_only,
  minTable: r.min_table === 2 ? 2 : 3,
  status: r.status,
  endReason: r.end_reason,
  seatsVersion: r.seats_version,
  titleReview: r.title_review,
  titleRisk: r.title_risk,
  titleReviewedAt: isoOrNull(r.title_reviewed_at),
  titleReviewedBy: r.title_reviewed_by,
  shareCode: r.share_code,
  confirmedAt: isoOrNull(r.confirmed_at),
  endedAt: isoOrNull(r.ended_at),
  afterNotifiedAt: isoOrNull(r.after_notified_at),
  chatErasedAt: isoOrNull(r.chat_erased_at),
  tookPlace: r.took_place,
  reviewWorld: r.review_world,
  createdAt: iso(r.created_at),
  hiddenAt: isoOrNull(r.hidden_at ?? null),
  titleAlertedAt: isoOrNull(r.title_alerted_at ?? null),
});

const planPatchRow = (p: PlanPatch): Partial<PlanRow> => {
  const row: Partial<PlanRow> = {};
  if (p.status !== undefined) row.status = p.status;
  if (p.endReason !== undefined) row.end_reason = p.endReason;
  if (p.titleReview !== undefined) row.title_review = p.titleReview;
  if (p.titleRisk !== undefined) row.title_risk = p.titleRisk;
  if (p.titleReviewedAt !== undefined) row.title_reviewed_at = p.titleReviewedAt;
  if (p.titleReviewedBy !== undefined) row.title_reviewed_by = p.titleReviewedBy;
  if (p.confirmedAt !== undefined) row.confirmed_at = p.confirmedAt;
  if (p.endedAt !== undefined) row.ended_at = p.endedAt;
  if (p.afterNotifiedAt !== undefined) row.after_notified_at = p.afterNotifiedAt;
  if (p.chatErasedAt !== undefined) row.chat_erased_at = p.chatErasedAt;
  if (p.tookPlace !== undefined) row.took_place = p.tookPlace;
  if (p.hiddenAt !== undefined) row.hidden_at = p.hiddenAt;
  return row;
};


/** Ligne de `plans` d'un plan (insertion directe ou `plan_create_checked`). */
const planRow = (p: PlanRecord): Tables['plans']['Insert'] => ({
  id: p.id,
  host_id: p.hostId,
  place_id: p.placeId,
  zone_id: p.zoneId,
  cell: p.cell,
  title: p.title,
  starts_at: p.startsAt,
  local_day: p.localDay,
  timezone: p.timezone,
  capacity: p.capacity,
  women_only: p.womenOnly,
  min_table: p.minTable,
  status: p.status,
  end_reason: p.endReason,
  seats_version: p.seatsVersion,
  title_review: p.titleReview,
  title_risk: p.titleRisk,
  title_reviewed_at: p.titleReviewedAt,
  title_reviewed_by: p.titleReviewedBy,
  share_code: p.shareCode,
  confirmed_at: p.confirmedAt,
  ended_at: p.endedAt,
  after_notified_at: p.afterNotifiedAt,
  chat_erased_at: p.chatErasedAt,
  took_place: p.tookPlace,
  review_world: p.reviewWorld,
  created_at: p.createdAt,
});

export class SupabasePlansRepository implements PlansRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('plans');
  }
  async createChecked(p: PlanRecord, since: string, expectPosed: number, expectActive: number): Promise<'created' | 'retry'> {
    const { data, error } = await this.client.rpc('plan_create_checked', { p_plan: planRow(p) as Json, p_since: since, p_expect_posed: expectPosed, p_expect_active: expectActive });
    check(error, 'plan_create_checked');
    if (data !== 'created' && data !== 'retry') throw new Error(`plan_create_checked : réponse inattendue ${String(data)}`);
    return data;
  }
  async create(p: PlanRecord): Promise<void> {
    const { error } = await this.table.insert(planRow(p));
    check(error, 'plans.create');
  }
  async find(id: string): Promise<PlanRecord | null> {
    const { data, error } = await this.table.select('*').eq('id', id).maybeSingle();
    check(error, 'plans.find');
    return data ? planFromRow(data) : null;
  }
  async findMany(ids: readonly string[]): Promise<PlanRecord[]> {
    const out: PlanRecord[] = [];
    for (const part of chunks([...new Set(ids)])) {
      const { data, error } = await this.table.select('*').in('id', part);
      check(error, 'plans.findMany');
      out.push(...(data ?? []).map(planFromRow));
    }
    return out;
  }
  async listLive(cells: readonly string[], fromDay: string, toDay: string, limit: number): Promise<PlanRecord[]> {
    const out: PlanRecord[] = [];
    for (const part of chunks([...new Set(cells)])) {
      const { data, error } = await this.table
        .select('*')
        .in('status', ['open', 'confirmed'])
        .in('cell', part)
        .gte('local_day', fromDay)
        .lte('local_day', toDay)
        .order('starts_at')
        .limit(limit);
      check(error, 'plans.listLive');
      out.push(...(data ?? []).map(planFromRow));
    }
    return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id)).slice(0, limit);
  }
  async markAfterNotified(id: string, at: string): Promise<boolean> {
    const { data, error } = await this.table.update({ after_notified_at: at }).eq('id', id).is('after_notified_at', null).select('id');
    check(error, 'plans.markAfterNotified');
    return (data?.length ?? 0) > 0;
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    const { data, error } = await this.table.select('id').lt('local_day', day).order('local_day').limit(limit);
    check(error, 'plans.purgeBefore (lecture)');
    let n = 0;
    for (const part of chunks((data ?? []).map((r) => r.id))) {
      const del = await this.table.delete().in('id', part).select('id');
      check(del.error, 'plans.purgeBefore');
      n += del.data?.length ?? 0;
    }
    return n;
  }
  async purgeOrphans(limit: number): Promise<number> {
    const { data, error } = await this.client.rpc('plans_purge_orphans', { p_limit: limit });
    check(error, 'plans_purge_orphans');
    return data ?? 0;
  }
  /** Lecture par pages de 1 000 (plafond de PostgREST), jusqu'à `limit`. */
  private async pages(build: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>, limit: number, what: string): Promise<PlanRecord[]> {
    const out: PlanRecord[] = [];
    for (let from = 0; from < limit; from += 1000) {
      const { data, error } = await build(from, Math.min(from + 999, limit - 1));
      check(error as Parameters<typeof check>[0], what);
      const rows = (data ?? []) as PlanRow[];
      out.push(...rows.map(planFromRow));
      if (rows.length < 1000) break;
    }
    return out;
  }
  async listByDays(fromDay: Day, toDay: Day, limit: number): Promise<PlanRecord[]> {
    return this.pages((a, b) => this.table.select('*').gte('local_day', fromDay).lte('local_day', toDay).is('review_world', null).order('local_day').order('id').range(a, b), limit, 'plans.listByDays');
  }
  async listByZoneDays(zoneId: string, fromDay: Day, toDay: Day, limit: number): Promise<PlanRecord[]> {
    // Index plans_zone_day_idx (zone_id, local_day, status).
    return this.pages(
      (a, b) => this.table.select('*').eq('zone_id', zoneId).gte('local_day', fromDay).lte('local_day', toDay).neq('status', 'removed').is('review_world', null).order('created_at').order('id').range(a, b),
      limit,
      'plans.listByZoneDays',
    );
  }
  async listByHost(hostId: string, since: string): Promise<PlanRecord[]> {
    const { data, error } = await this.table.select('*').eq('host_id', hostId).gte('created_at', since).order('created_at', { ascending: false });
    check(error, 'plans.listByHost');
    return (data ?? []).map(planFromRow);
  }
  async update(id: string, patch: PlanPatch, expectStatus?: PlanRecord['status'], expectSeatsVersion?: number): Promise<boolean> {
    let q = this.table.update(planPatchRow(patch)).eq('id', id);
    if (expectStatus !== undefined) q = q.eq('status', expectStatus);
    if (expectSeatsVersion !== undefined) q = q.eq('seats_version', expectSeatsVersion);
    const { data, error } = await q.select('id');
    check(error, 'plans.update');
    return (data?.length ?? 0) > 0;
  }
  async listOpenStartingBefore(startsBefore: string, limit: number): Promise<PlanRecord[]> {
    const { data, error } = await this.table.select('*').eq('status', 'open').lte('starts_at', startsBefore).order('starts_at').limit(limit);
    check(error, 'plans.listOpenStartingBefore');
    return (data ?? []).map(planFromRow);
  }
  async listConfirmedStartedBefore(startedBefore: string, limit: number): Promise<PlanRecord[]> {
    const { data, error } = await this.table.select('*').eq('status', 'confirmed').lte('starts_at', startedBefore).order('starts_at').limit(limit);
    check(error, 'plans.listConfirmedStartedBefore');
    return (data ?? []).map(planFromRow);
  }
  async listAfterPending(startedBefore: string, limit: number): Promise<PlanRecord[]> {
    const { data, error } = await this.table
      .select('*')
      .eq('status', 'ended')
      .is('after_notified_at', null)
      .lte('starts_at', startedBefore)
      .order('starts_at')
      .limit(limit);
    check(error, 'plans.listAfterPending');
    return (data ?? []).map(planFromRow);
  }
  async listChatNotErased(startedBefore: string, limit: number): Promise<PlanRecord[]> {
    const { data, error } = await this.table
      .select('*')
      .is('chat_erased_at', null)
      .neq('status', 'open')
      .lte('starts_at', startedBefore)
      .order('starts_at')
      .limit(limit);
    check(error, 'plans.listChatNotErased');
    return (data ?? []).map(planFromRow);
  }
  async listLiveWithoutHost(limit: number): Promise<PlanRecord[]> {
    const { data, error } = await this.table.select('*').is('host_id', null).in('status', ['open', 'confirmed']).order('starts_at').limit(limit);
    check(error, 'plans.listLiveWithoutHost');
    return (data ?? []).map(planFromRow);
  }
  async titleQueue(limit: number): Promise<PlanRecord[]> {
    const { data, error } = await this.table
      .select('*')
      .eq('title_review', 'pending')
      .in('status', ['open', 'confirmed'])
      .is('review_world', null)
      .order('hidden_at', { ascending: false, nullsFirst: false })
      .order('title_risk', { ascending: false })
      .order('created_at')
      .limit(limit);
    check(error, 'plans.titleQueue');
    return (data ?? []).map(planFromRow);
  }
  async claimTitleAlerts(createdBefore: string | null, at: string): Promise<PlanRecord[]> {
    // Mise à jour conditionnelle (title_alerted_at nul) : deux minuteurs ne réservent jamais le même titre.
    let q = this.table.update({ title_alerted_at: at }).eq('title_review', 'pending').in('status', ['open', 'confirmed']).is('title_alerted_at', null);
    if (createdBefore) q = q.lte('created_at', createdBefore);
    const { data, error } = await q.select('*');
    check(error, 'plans.claimTitleAlerts');
    return (data ?? []).map(planFromRow);
  }
  async setShareCode(id: string, code: string): Promise<boolean> {
    const { data, error } = await this.table.update({ share_code: code }).eq('id', id).select('id');
    if (isUniqueViolation(error)) return false;
    check(error, 'plans.setShareCode');
    return (data?.length ?? 0) > 0;
  }
  async findByShareCode(code: string): Promise<PlanRecord | null> {
    const { data, error } = await this.table.select('*').eq('share_code', code).maybeSingle();
    check(error, 'plans.findByShareCode');
    return data ? planFromRow(data) : null;
  }
}

// ── Places à la tablée ─────────────────────────────────────────────────────
const seatFromRow = (r: SeatRow): PlanSeatRecord => ({
  id: r.id,
  planId: r.plan_id,
  userId: r.user_id,
  role: r.role,
  status: r.status,
  joinedAt: iso(r.joined_at),
  confirmedAt: isoOrNull(r.confirmed_at),
  leftAt: isoOrNull(r.left_at),
  feeling: r.feeling,
  feelingAt: isoOrNull(r.feeling_at),
  lastReadAt: isoOrNull(r.last_read_at),
});
const byArrival = (a: PlanSeatRecord, b: PlanSeatRecord): number => a.joinedAt.localeCompare(b.joinedAt) || a.userId.localeCompare(b.userId);
const isTakeResult = (v: unknown): v is SeatTakeResult => typeof v === 'string' && (SEAT_TAKE_RESULTS as readonly string[]).includes(v);

export class SupabasePlanSeatsRepository implements PlanSeatsRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('plan_seats');
  }
  /** `at` : l'heure de la base fait foi pour `joined_at` (la fonction SQL écrit `now()`). */
  async take(planId: string, userId: string, role: SeatRole, _at: string): Promise<SeatTakeResult> {
    const { data, error } = await this.client.rpc('plan_seat_take', { p_plan: planId, p_user: userId, p_role: role });
    check(error, 'plan_seat_take');
    if (!isTakeResult(data)) throw new Error(`plan_seat_take : réponse inattendue ${String(data)}`);
    return data;
  }
  async takeChecked(planId: string, userId: string, role: SeatRole, _at: string, expectActive: number): Promise<SeatTakeResult | 'retry'> {
    const { data, error } = await this.client.rpc('plan_seat_take_checked', { p_plan: planId, p_user: userId, p_role: role, p_expect_active: expectActive });
    check(error, 'plan_seat_take_checked');
    if (data === 'retry') return 'retry';
    if (!isTakeResult(data)) throw new Error(`plan_seat_take_checked : réponse inattendue ${String(data)}`);
    return data;
  }
  async find(planId: string, userId: string): Promise<PlanSeatRecord | null> {
    const { data, error } = await this.table.select('*').eq('plan_id', planId).eq('user_id', userId).maybeSingle();
    check(error, 'plan_seats.find');
    return data ? seatFromRow(data) : null;
  }
  async listForPlan(planId: string): Promise<PlanSeatRecord[]> {
    return this.listForPlans([planId]);
  }
  async listForPlans(planIds: readonly string[]): Promise<PlanSeatRecord[]> {
    const out: PlanSeatRecord[] = [];
    for (const part of chunks([...new Set(planIds)])) {
      const rows = await readAll((a, b) => this.table.select('*').in('plan_id', part).order('id').range(a, b), 'plan_seats.listForPlans');
      out.push(...rows.map(seatFromRow));
    }
    return out.sort(byArrival);
  }
  async listForUser(userId: string, statuses: readonly SeatStatus[]): Promise<PlanSeatRecord[]> {
    if (statuses.length === 0) return [];
    const { data, error } = await this.table.select('*').eq('user_id', userId).in('status', [...statuses]);
    check(error, 'plan_seats.listForUser');
    return (data ?? []).map(seatFromRow).sort(byArrival);
  }
  async update(planId: string, userId: string, patch: PlanSeatPatch): Promise<boolean> {
    if (patch.status === 'confirmed') throw new Error('plan_seats : une confirmation ne s’écrit que par confirm()');
    let wrote = false;
    if (patch.status === 'left' || patch.status === 'removed') {
      const { data, error } = await this.client.rpc('plan_seat_set', {
        p_plan: planId,
        p_user: userId,
        p_status: patch.status,
        p_at: patch.leftAt ?? new Date().toISOString(),
      });
      check(error, 'plan_seat_set');
      if (data !== true) return false;
      wrote = true;
    }
    const row: Partial<SeatRow> = {};
    if (patch.feeling !== undefined) row.feeling = patch.feeling;
    if (patch.feelingAt !== undefined) row.feeling_at = patch.feelingAt;
    if (patch.lastReadAt !== undefined) row.last_read_at = patch.lastReadAt;
    if (Object.keys(row).length === 0) return wrote;
    const { data, error } = await this.table.update(row).eq('plan_id', planId).eq('user_id', userId).select('id');
    check(error, 'plan_seats.update');
    return wrote || (data?.length ?? 0) > 0;
  }
  async confirm(planId: string, userIds: readonly string[], at: string, expectVersion: number): Promise<boolean> {
    const { data, error } = await this.client.rpc('plan_seats_confirm', { p_plan: planId, p_users: [...userIds], p_at: at, p_version: expectVersion });
    check(error, 'plan_seats_confirm');
    return data === true;
  }
}

// ── Chat du plan ───────────────────────────────────────────────────────────
const eventVarsOf = (v: Json): PlanMessageRecord['eventVars'] => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const o = v as Record<string, unknown>;
  return {
    ...(typeof o.name === 'string' ? { name: o.name } : {}),
    ...(typeof o.minimoa === 'string' ? { minimoa: o.minimoa } : {}),
  };
};
const messageFromRow = (r: MessageRow): PlanMessageRecord => ({
  id: r.id,
  planId: r.plan_id,
  authorKind: r.author_kind,
  authorId: r.author_id,
  kind: r.kind,
  body: r.body,
  event: r.event as PlanMessageRecord['event'],
  eventVars: eventVarsOf(r.event_vars),
  createdAt: iso(r.created_at),
});

export class SupabasePlanMessagesRepository implements PlanMessagesRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('plan_messages');
  }
  async add(messages: readonly PlanMessageRecord[]): Promise<void> {
    if (messages.length === 0) return;
    const { error } = await this.table.insert(
      messages.map((m) => ({
        id: m.id,
        plan_id: m.planId,
        author_kind: m.authorKind,
        author_id: m.authorId,
        kind: m.kind,
        body: m.body,
        event: m.event,
        event_vars: m.eventVars as Json,
        created_at: m.createdAt,
      })),
    );
    check(error, 'plan_messages.add');
  }
  async find(id: string): Promise<PlanMessageRecord | null> {
    const { data, error } = await this.table.select('*').eq('id', id).maybeSingle();
    check(error, 'plan_messages.find');
    return data ? messageFromRow(data) : null;
  }
  async page(planId: string, before: string | null, limit: number): Promise<PlanMessageRecord[]> {
    let q = this.table.select('*').eq('plan_id', planId);
    if (before !== null) q = q.lt('created_at', before);
    const { data, error } = await q.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(limit);
    check(error, 'plan_messages.page');
    return (data ?? []).map(messageFromRow);
  }
  async latest(planIds: readonly string[]): Promise<Map<string, PlanMessageRecord>> {
    const out = new Map<string, PlanMessageRecord>();
    // Un plan compte au plus 6 places : quelques lectures courtes, une par plan.
    for (const planId of new Set(planIds)) {
      const [last] = await this.page(planId, null, 1);
      if (last) out.set(planId, last);
    }
    return out;
  }
  async countUnread(planId: string, userId: string, since: string | null, hidden: readonly string[] = []): Promise<number> {
    // Une seule expression : messages du minimoa et du service, ou d'auteurs autres que moi et que les personnes cachées.
    let q = this.table.select('id', { count: 'exact', head: true }).eq('plan_id', planId).or(`author_id.is.null,author_id.not.in.(${[userId, ...hidden].join(',')})`);
    if (since !== null) q = q.gt('created_at', since);
    const { count, error } = await q;
    check(error, 'plan_messages.countUnread');
    return count ?? 0;
  }
  async context(planId: string, messageId: string, around: number): Promise<PlanMessageRecord[]> {
    const target = await this.find(messageId);
    if (!target || target.planId !== planId) return [];
    const [before, after] = await Promise.all([
      this.table.select('*').eq('plan_id', planId).lt('created_at', target.createdAt).order('created_at', { ascending: false }).limit(around),
      this.table.select('*').eq('plan_id', planId).gt('created_at', target.createdAt).order('created_at').limit(around),
    ]);
    check(before.error, 'plan_messages.context (avant)');
    check(after.error, 'plan_messages.context (après)');
    return [...(before.data ?? []).map(messageFromRow).reverse(), target, ...(after.data ?? []).map(messageFromRow)];
  }
  async erase(planId: string): Promise<number> {
    const { data, error } = await this.table.delete().eq('plan_id', planId).select('id');
    check(error, 'plan_messages.erase');
    return data?.length ?? 0;
  }
}

// ── Bonjours du lendemain ──────────────────────────────────────────────────
const helloFromRow = (r: HelloRow): PlanHelloRecord => ({ planId: r.plan_id, fromUser: r.from_user, toUser: r.to_user, createdAt: iso(r.created_at) });

export class SupabasePlanHellosRepository implements PlanHellosRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('plan_hellos');
  }
  async add(h: PlanHelloRecord): Promise<{ mutual: boolean }> {
    const { error } = await this.table.upsert(
      { plan_id: h.planId, from_user: h.fromUser, to_user: h.toUser, created_at: h.createdAt },
      { onConflict: 'plan_id,from_user,to_user', ignoreDuplicates: true },
    );
    check(error, 'plan_hellos.add');
    const back = await this.table.select('plan_id').eq('plan_id', h.planId).eq('from_user', h.toUser).eq('to_user', h.fromUser).maybeSingle();
    check(back.error, 'plan_hellos.add (réponse)');
    return { mutual: back.data !== null };
  }
  async listFrom(planId: string, fromUser: string): Promise<PlanHelloRecord[]> {
    const { data, error } = await this.table.select('*').eq('plan_id', planId).eq('from_user', fromUser);
    check(error, 'plan_hellos.listFrom');
    return (data ?? []).map(helloFromRow);
  }
  async purgeUnanswered(before: string): Promise<number> {
    const { data, error } = await this.table.select('*').lt('created_at', before).limit(1000);
    check(error, 'plan_hellos.purgeUnanswered (lecture)');
    let n = 0;
    for (const h of (data ?? []).map(helloFromRow)) {
      const back = await this.table.select('plan_id').eq('plan_id', h.planId).eq('from_user', h.toUser).eq('to_user', h.fromUser).maybeSingle();
      check(back.error, 'plan_hellos.purgeUnanswered (réponse)');
      if (back.data) continue;
      const del = await this.table.delete().eq('plan_id', h.planId).eq('from_user', h.fromUser).eq('to_user', h.toUser);
      check(del.error, 'plan_hellos.purgeUnanswered');
      n += 1;
    }
    return n;
  }
}

// ── Tournée ────────────────────────────────────────────────────────────────
const showingFromRow = (r: ShowingRow): PlanShowingRecord => ({
  planId: r.plan_id,
  userId: r.user_id,
  featured: r.featured,
  shownAt: iso(r.shown_at),
  pushedAt: isoOrNull(r.pushed_at),
});

export class SupabasePlanShowingsRepository implements PlanShowingsRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('plan_showings');
  }
  async record(s: PlanShowingRecord): Promise<void> {
    // La première fois compte : on n'écrase pas `shown_at` ; `featured` et `pushed_at` ne font que s'ajouter.
    const { error } = await this.table.upsert(
      { plan_id: s.planId, user_id: s.userId, featured: s.featured, shown_at: s.shownAt, pushed_at: s.pushedAt },
      { onConflict: 'plan_id,user_id', ignoreDuplicates: true },
    );
    check(error, 'plan_showings.record');
    if (s.featured) {
      const up = await this.table.update({ featured: true }).eq('plan_id', s.planId).eq('user_id', s.userId);
      check(up.error, 'plan_showings.record (mis en avant)');
    }
    if (s.pushedAt !== null) {
      const up = await this.table.update({ pushed_at: s.pushedAt }).eq('plan_id', s.planId).eq('user_id', s.userId).is('pushed_at', null);
      check(up.error, 'plan_showings.record (poussé)');
    }
  }
  async countForPlan(planId: string): Promise<number> {
    const { count, error } = await this.table.select('plan_id', { count: 'exact', head: true }).eq('plan_id', planId);
    check(error, 'plan_showings.countForPlan');
    return count ?? 0;
  }
  async listForUser(userId: string, since: string): Promise<PlanShowingRecord[]> {
    const { data, error } = await this.table.select('*').eq('user_id', userId).gte('shown_at', since);
    check(error, 'plan_showings.listForUser');
    return (data ?? []).map(showingFromRow);
  }
  async purgeBefore(before: string): Promise<number> {
    const { data, error } = await this.table.delete().lt('shown_at', before).select('plan_id');
    check(error, 'plan_showings.purgeBefore');
    return data?.length ?? 0;
  }
}

// ── Les cinq questions ─────────────────────────────────────────────────────
const tasteFromRow = (r: TasteRow): TasteAnswerRecord => ({
  userId: r.user_id,
  questionId: r.question_id,
  choice: r.choice,
  source: r.source,
  answeredOn: r.answered_on,
});

export class SupabaseTasteAnswersRepository implements TasteAnswersRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('taste_answers');
  }
  async put(answers: readonly TasteAnswerRecord[]): Promise<void> {
    if (answers.length === 0) return;
    const { error } = await this.table.upsert(
      answers.map((a) => ({ user_id: a.userId, question_id: a.questionId, choice: a.choice, source: a.source, answered_on: a.answeredOn })),
      { onConflict: 'user_id,question_id' },
    );
    check(error, 'taste_answers.put');
  }
  async listForUser(userId: string): Promise<TasteAnswerRecord[]> {
    const { data, error } = await this.table.select('*').eq('user_id', userId);
    check(error, 'taste_answers.listForUser');
    return (data ?? []).map(tasteFromRow);
  }
  async listForUsers(userIds: readonly string[]): Promise<TasteAnswerRecord[]> {
    const out: TasteAnswerRecord[] = [];
    for (const part of chunks([...new Set(userIds)])) {
      const rows = await readAll((a, b) => this.table.select('*').in('user_id', part).order('user_id').order('question_id').range(a, b), 'taste_answers.listForUsers');
      out.push(...rows.map(tasteFromRow));
    }
    return out;
  }
}

// ── Villes ouvertes ────────────────────────────────────────────────────────
type OpenCityRow = Tables['open_cities']['Row'];
const openCityFromRow = (r: OpenCityRow): OpenCityRecord => ({
  id: r.id,
  name: r.name,
  departement: r.departement,
  centerLat: r.center_lat,
  centerLng: r.center_lng,
  radiusKm: r.radius_km,
  open: r.open,
  openedAt: isoOrNull(r.opened_at),
  openedBy: r.opened_by,
  createdAt: iso(r.created_at),
});

export class SupabaseOpenCitiesRepository implements OpenCitiesRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('open_cities');
  }
  async listAll(): Promise<OpenCityRecord[]> {
    const { data, error } = await this.table.select('*').order('name').limit(2000);
    check(error, 'open_cities.listAll');
    return (data ?? []).map(openCityFromRow);
  }
  async find(id: string): Promise<OpenCityRecord | null> {
    const { data, error } = await this.table.select('*').eq('id', id).maybeSingle();
    check(error, 'open_cities.find');
    return data ? openCityFromRow(data) : null;
  }
  async ensure(c: Omit<OpenCityRecord, 'open' | 'openedAt' | 'openedBy'>): Promise<OpenCityRecord> {
    const { error } = await this.table.upsert(
      { id: c.id, name: c.name, departement: c.departement, center_lat: c.centerLat, center_lng: c.centerLng, radius_km: c.radiusKm, created_at: c.createdAt },
      { onConflict: 'id', ignoreDuplicates: true },
    );
    check(error, 'open_cities.ensure');
    return (await this.find(c.id)) as OpenCityRecord;
  }
  async setOpen(id: string, open: boolean, by: string, at: string): Promise<OpenCityRecord | null> {
    const { data, error } = await this.table
      .update({ open, updated_at: at, ...(open ? { opened_at: at, opened_by: by } : {}) })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    check(error, 'open_cities.setOpen');
    return data ? openCityFromRow(data) : null;
  }
}
