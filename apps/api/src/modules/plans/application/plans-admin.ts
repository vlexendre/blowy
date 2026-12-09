/**
 * Administration des plans (ADR 0001 §5, §7, §11) : la vue « Lieux » (par ville ; valider, avec « lieu public »
 * confirmé, refuser, corriger), et les chiffres des plans par ville et par semaine (agrégés).
 * Qui a proposé un lieu n'est jamais montré ; un lieu n'est jamais validé automatiquement.
 */
import { Inject, Injectable } from '@nestjs/common';
import type { AdminPlace, AdminPlaceEditBody, AdminPlaceReviewBody, AdminPlaces, AdminPlacesQuery, AdminPlanStats } from '@blowy/contract';
import { planCityOfZone, planStats, statsFrom, zoneById } from '@blowy/domain';
import { DomainError } from '../../../shared/errors';
import type { PlanPlaceRecord } from '../ports';
import { PlansCore } from './plans-core';

const PLACES_PAGE = 300;
const STATS_SCAN = 50_000;

const toAdminPlace = (p: PlanPlaceRecord): AdminPlace => ({
  id: p.id,
  name: p.name,
  kind: p.kind,
  street: p.street,
  zoneId: p.zoneId,
  city: p.city,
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
  constructor(@Inject(PlansCore) private readonly core: PlansCore) {}

  async places(q: AdminPlacesQuery): Promise<AdminPlaces> {
    const [items, counts] = await Promise.all([this.core.places.listByCity(q.city, q.status, q.q ?? null, PLACES_PAGE), this.core.places.countByCity(q.city)]);
    return { items: items.map(toAdminPlace), counts };
  }

  /** Valider (« lieu public » confirmé par le contrat) ou refuser, par lot. Rend le nombre de lieux changés. */
  async review(body: AdminPlaceReviewBody, by: string): Promise<number> {
    return this.core.places.review(body.ids, body.decision === 'list' ? 'listed' : 'retired', by, this.core.stamp());
  }

  async edit(id: string, body: AdminPlaceEditBody): Promise<AdminPlace> {
    const updated = await this.core.places.update(id, { ...(body.name !== undefined ? { name: body.name } : {}), ...(body.kind !== undefined ? { kind: body.kind } : {}), ...(body.street !== undefined ? { street: body.street } : {}) });
    if (!updated) throw new DomainError('not_found');
    return toAdminPlace(updated);
  }

  async stats(weeks: number): Promise<AdminPlanStats> {
    const today = this.core.today();
    const plans = await this.core.plans.listByDays(statsFrom(today, weeks), today, STATS_SCAN);
    return planStats(
      plans.map((p) => {
        const zone = zoneById(p.zoneId);
        return { localDay: p.localDay, city: (zone ? planCityOfZone(zone) : null) ?? 'autre', status: p.status, endReason: p.endReason, confirmedAt: p.confirmedAt, tookPlace: p.tookPlace };
      }),
    );
  }
}
