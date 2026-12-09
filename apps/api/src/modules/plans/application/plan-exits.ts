/**
 * Sorties de table imposées par la sécurité (docs/adr/0001-plans.md §6), appelées par d'autres modules :
 * - un blocage entre deux personnes assises au même plan vivant : qui bloque quitte la table, sauf s'il a posé le plan
 *   (alors la place de l'autre est retirée) ; la tablée est recalculée ;
 * - une suppression de compte : ses places sont retirées, ses plans annulés, avant que le compte ne parte.
 */
import { Inject, Injectable } from '@nestjs/common';
import { LIVE_PLAN_STATUSES, isActiveSeat, nextPlanStatus } from '@blowy/domain';
import { PlanNotices } from './plan-notices';
import { PlanTable } from './plan-table';
import { PlansCore } from './plans-core';

@Injectable()
export class PlanExits {
  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(PlanTable) private readonly table: PlanTable,
    @Inject(PlanNotices) private readonly notices: PlanNotices,
  ) {}

  /** Plans vivants où `userId` a une place active. */
  private async livePlansOf(userId: string) {
    const seats = await this.core.seats.listForUser(userId, ['pending', 'confirmed']);
    const plans = (await this.core.plans.findMany([...new Set(seats.map((s) => s.planId))])).filter((p) => LIVE_PLAN_STATUSES.includes(p.status));
    return this.core.loadMany(plans);
  }

  async onBlock(blockerId: string, blockedId: string): Promise<void> {
    for (const loaded of await this.livePlansOf(blockerId)) {
      if (!loaded.seats.some((s) => s.userId === blockedId && isActiveSeat(s.status))) continue;
      if (loaded.plan.hostId === blockerId) await this.table.leave(loaded, blockedId, 'removed');
      else await this.table.leave(loaded, blockerId, 'left');
    }
  }

  /** Compte suspendu : comme une suppression (places retirées, plans annulés), sans aucune notification vers lui. */
  async onSuspended(userId: string): Promise<number> {
    const live = await this.livePlansOf(userId);
    await this.onAccountDeleted(userId);
    return live.length;
  }

  async onAccountDeleted(userId: string): Promise<void> {
    for (const loaded of await this.livePlansOf(userId)) {
      if (loaded.plan.hostId === userId) {
        const change = nextPlanStatus(loaded.plan, { kind: 'host_gone' });
        // Les autres places sont prévenues ; jamais la personne partie (suspendue ou supprimée).
        if (change.changed && (await this.core.plans.update(loaded.plan.id, { status: change.status, endReason: change.endReason, endedAt: this.core.stamp() }, loaded.plan.status)))
          await this.notices.ended(loaded.plan, change.status, change.endReason, loaded.seats, userId);
      } else await this.table.leave(loaded, userId, 'removed');
    }
  }
}
