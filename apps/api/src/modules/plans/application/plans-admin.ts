/**
 * Administration des plans (ADR 0001 §5, §7, §11) : la vue « Lieux » (par ville ; valider, avec « lieu public »
 * confirmé, refuser, corriger), et les chiffres des plans par ville et par semaine (agrégés).
 * Qui a proposé un lieu n'est jamais montré ; un lieu n'est jamais validé automatiquement.
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AuditLogRepository } from '../../admin/ports';
import { AUDIT_LOG } from '../../admin/tokens';
import type { AdminCities, AdminCity, AdminCityBody, AdminPlace, AdminPlaceEditBody, AdminPlaceReviewBody, AdminPlaces, AdminPlacesQuery, AdminPlanStats } from '@blowy/contract';
import { cityAreaOfPlaces, planStats, statsFrom } from '@blowy/domain';
import { OpenCities } from './open-cities';
import type { OpenCityRecord } from '../ports';
import { DomainError } from '../../../shared/errors';
import type { PlanPlaceRecord } from '../ports';
import { PlansCore } from './plans-core';

const PLACES_PAGE = 300;
const STATS_SCAN = 50_000;
/** Communes à ouvrir montrées au plus. */
const CANDIDATES_MAX = 300;
/** Lieux validés lus pour tirer le centre et le rayon d'une ville à ouvrir. */
const CITY_POINTS_MAX = 1000;

const mostFrequent = (xs: readonly string[]): string | null => {
  const n = new Map<string, number>();
  for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

const toAdminPlace = (p: PlanPlaceRecord): AdminPlace => ({
  id: p.id,
  name: p.name,
  kind: p.kind,
  street: p.street,
  zoneId: p.zoneId,
  city: p.city,
  departement: p.departement ?? null,
  status: p.status,
  source: p.source,
  sourceRef: p.sourceRef,
  point: { latitude: p.lat, longitude: p.lng },
  note: p.note ?? null,
  reviewedAt: p.reviewedAt,
  reviewedBy: p.reviewedBy,
  createdAt: p.createdAt,
});

@Injectable()
export class PlansAdmin {
  private readonly logger = new Logger(PlansAdmin.name);
  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(AUDIT_LOG) private readonly audit: AuditLogRepository,
    @Inject(OpenCities) private readonly openCities: OpenCities,
  ) {}

  /** Une ligne du journal par lieu : action propre, aucune personne visée, le nom et l'identifiant dans le motif. */
  private async log(by: string, action: 'place_list' | 'place_retire' | 'place_edit', place: Pick<PlanPlaceRecord, 'id' | 'name' | 'city'>, detail = ''): Promise<void> {
    const what = action === 'place_list' ? 'Lieu validé (lieu public confirmé)' : action === 'place_retire' ? 'Lieu refusé' : 'Lieu corrigé';
    await this.audit.append({ at: this.core.stamp(), adminEmail: by, action, targetUserId: null, targetName: null, reportId: null, reason: `${what} : « ${place.name} », ${place.city} (${place.id})${detail}`, until: null });
  }

  /** Vue « Lieux » : par ville ou par département, un type si donné ; le compte par statut du même filtre. */
  async places(q: AdminPlacesQuery): Promise<AdminPlaces> {
    const filter = { city: q.cityId ?? q.city ?? null, departement: q.departement ?? null, kind: q.kind ?? null };
    const [items, counts] = await Promise.all([this.core.places.listFiltered(filter, q.status, q.q ?? null, PLACES_PAGE), this.core.places.countFiltered(filter)]);
    return { items: items.map(toAdminPlace), counts };
  }

  // ── Villes ouvertes ──────────────────────────────────────────────────────
  private async toAdminCity(c: OpenCityRecord): Promise<AdminCity> {
    return {
      id: c.id,
      name: c.name,
      departement: c.departement,
      center: { latitude: c.centerLat, longitude: c.centerLng },
      radiusKm: c.radiusKm,
      open: c.open,
      openedAt: c.openedAt,
      openedBy: c.openedBy,
      places: await this.core.places.countFiltered({ city: c.id }),
    };
  }

  /** Villes connues (ouvertes ou non), et communes qui ont des lieux sans ligne de ville (à ouvrir). */
  async cities(): Promise<AdminCities> {
    const [known, candidates] = await Promise.all([this.openCities.repo().listAll(), this.core.places.cityCandidates(CANDIDATES_MAX)]);
    const ids = new Set(known.map((c) => c.id));
    return {
      items: await Promise.all(known.map((c) => this.toAdminCity(c))),
      candidates: candidates.filter((c) => !ids.has(c.city)).map((c) => ({ id: c.city, departement: c.departement, listed: c.listed, draft: c.draft })),
    };
  }

  /**
   * Ouvrir ou fermer une ville (confirmation exigée par le contrat), journalisé. Ouvrir une commune sans ligne la crée :
   * nom donné, centre et rayon tirés de ses lieux validés (au moins un), département le plus fréquent de ses lieux.
   */
  async setCity(id: string, body: AdminCityBody, by: string): Promise<AdminCity> {
    const repo = this.openCities.repo();
    let city = await repo.find(id);
    if (!city) {
      if (!body.open) throw new DomainError('not_found');
      if (!body.name) throw new DomainError('invalid', () => 'Donne le nom de la ville.');
      const points = await this.core.places.listedPointsOfCity(id, CITY_POINTS_MAX);
      const area = cityAreaOfPlaces(points);
      const departement = mostFrequent(points.map((p) => p.departement).filter((d): d is string => !!d));
      if (!area || !departement) throw new DomainError('conflict', () => 'Valide d’abord des lieux publics de cette ville.');
      city = await repo.ensure({ id, name: body.name, departement, centerLat: area.center.lat, centerLng: area.center.lng, radiusKm: area.radiusKm, createdAt: this.core.stamp() });
    }
    const at = this.core.stamp();
    const updated = (await repo.setOpen(id, body.open, by, at)) ?? city;
    this.openCities.invalidate();
    await this.audit.append({
      at,
      adminEmail: by,
      action: body.open ? 'city_open' : 'city_close',
      targetUserId: null,
      targetName: null,
      reportId: null,
      reason: `${body.open ? 'Ville ouverte aux plans' : 'Ville fermée aux plans'} : ${updated.name} (${updated.id}, ${updated.departement})`,
      until: null,
    });
    return this.toAdminCity(updated);
  }

  /** Valider (« lieu public » confirmé par le contrat) ou refuser, par lot. Rend le nombre de lieux changés. */
  async review(body: AdminPlaceReviewBody, by: string): Promise<number> {
    const places = await this.core.places.findMany(body.ids);
    const changed = await this.core.places.review(places.map((p) => p.id), body.decision === 'list' ? 'listed' : 'retired', by, this.core.stamp());
    for (const p of places) await this.log(by, body.decision === 'list' ? 'place_list' : 'place_retire', p);
    return changed;
  }

  async edit(id: string, body: AdminPlaceEditBody, by: string): Promise<AdminPlace> {
    const before = await this.core.places.find(id);
    if (!before) throw new DomainError('not_found');
    const updated = await this.core.places.update(id, { ...(body.name !== undefined ? { name: body.name } : {}), ...(body.kind !== undefined ? { kind: body.kind } : {}), ...(body.street !== undefined ? { street: body.street } : {}) });
    if (!updated) throw new DomainError('not_found');
    const changes = [
      before.name !== updated.name ? `nom : « ${before.name} » → « ${updated.name} »` : null,
      before.kind !== updated.kind ? `type : ${before.kind} → ${updated.kind}` : null,
      before.street !== updated.street ? `rue : ${before.street ?? '—'} → ${updated.street ?? '—'}` : null,
    ].filter(Boolean);
    if (changes.length > 0) await this.log(by, 'place_edit', updated, ` ; ${changes.join(' ; ')}`);
    return toAdminPlace(updated);
  }

  async stats(weeks: number): Promise<AdminPlanStats> {
    const today = this.core.today();
    const plans = await this.core.plans.listByDays(statsFrom(today, weeks), today, STATS_SCAN);
    // Plafond de lecture atteint : les chiffres sont partiels, et l'administration le dit (`partial`).
    const partial = plans.length >= STATS_SCAN;
    if (partial) this.logger.warn(`Chiffres des plans : plafond de lecture atteint (${STATS_SCAN} plans), chiffres partiels.`);
    // La ville d'un plan : celle de son lieu (toute commune ; « autre » si le lieu a disparu).
    const cityOf = new Map((await this.core.places.findMany([...new Set(plans.map((p) => p.placeId))])).map((pl) => [pl.id, pl.city]));
    const stats = planStats(
      plans.map((p) => ({ localDay: p.localDay, city: cityOf.get(p.placeId) ?? 'autre', status: p.status, endReason: p.endReason, confirmedAt: p.confirmedAt, tookPlace: p.tookPlace })),
    );
    return partial ? { ...stats, partial } : stats;
  }
}
