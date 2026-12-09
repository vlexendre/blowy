/**
 * Administration des plans (ADR 0001 §5, §7, §11) : la vue « Lieux » (par ville ; valider, avec « lieu public »
 * confirmé, refuser, corriger), et les chiffres des plans par ville et par semaine (agrégés).
 * Qui a proposé un lieu n'est jamais montré ; un lieu n'est jamais validé automatiquement.
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AuditLogRepository } from '../../admin/ports';
import { AUDIT_LOG } from '../../admin/tokens';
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
  private readonly logger = new Logger(PlansAdmin.name);
  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(AUDIT_LOG) private readonly audit: AuditLogRepository,
  ) {}

  /** Une ligne du journal par lieu : action propre, aucune personne visée, le nom et l'identifiant dans le motif. */
  private async log(by: string, action: 'place_list' | 'place_retire' | 'place_edit', place: Pick<PlanPlaceRecord, 'id' | 'name' | 'city'>, detail = ''): Promise<void> {
    const what = action === 'place_list' ? 'Lieu validé (lieu public confirmé)' : action === 'place_retire' ? 'Lieu refusé' : 'Lieu corrigé';
    await this.audit.append({ at: this.core.stamp(), adminEmail: by, action, targetUserId: null, targetName: null, reportId: null, reason: `${what} : « ${place.name} », ${place.city} (${place.id})${detail}`, until: null });
  }

  async places(q: AdminPlacesQuery): Promise<AdminPlaces> {
    const [items, counts] = await Promise.all([this.core.places.listByCity(q.city, q.status, q.q ?? null, PLACES_PAGE), this.core.places.countByCity(q.city)]);
    return { items: items.map(toAdminPlace), counts };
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
    const stats = planStats(
      plans.map((p) => {
        const zone = zoneById(p.zoneId);
        return { localDay: p.localDay, city: (zone ? planCityOfZone(zone) : null) ?? 'autre', status: p.status, endReason: p.endReason, confirmedAt: p.confirmedAt, tookPlace: p.tookPlace };
      }),
    );
    return partial ? { ...stats, partial } : stats;
  }
}
