/**
 * Notifications des plans (docs/adr/0001-plans.md §10) : qui prévenir, et quand. Les règles d'envoi (réglages « Tes
 * plans » et « Le chat du plan », heures calmes, paquets, délais, builds « Plans » seulement) sont celles du `Notifier`.
 * Jamais de prénom, de visage ni de nom de lieu dans le texte ; `about` (jamais affiché) fait respecter les blocages.
 * Rien ne part vers la personne qui vient d'agir, ni vers une place retirée.
 */
import { Inject, Injectable } from '@nestjs/common';
import { type PlanEndReason, type PlanStatus, isActiveSeat, isPlanTerminal } from '@blowy/domain';
import { NOTIFIER, type Notifier } from '../../../integrations/push/notifier';
import type { PlanRecord, PlanSeatRecord } from '../ports';

@Injectable()
export class PlanNotices {
  constructor(@Inject(NOTIFIER) private readonly notifier: Notifier) {}

  /**
   * Après un passage de la tablée : « C’est confirmé » pour chaque place confirmée par ce passage ; sinon, pour qui
   * pose, « Quelqu’un s’assoit à ta table » quand une personne vient d'arriver.
   */
  async tableSettled(plan: PlanRecord, newlyConfirmed: readonly string[], actorId: string | null, joinedId: string | null): Promise<void> {
    const vars = { planId: plan.id, expiresAt: plan.startsAt };
    for (const id of newlyConfirmed) if (id !== actorId) await this.notifier.notify(id, 'plan_confirmed', vars);
    if (joinedId && plan.hostId && plan.hostId !== joinedId && !newlyConfirmed.includes(plan.hostId)) {
      await this.notifier.notify(plan.hostId, 'plan_joined', { ...vars, about: joinedId });
    }
  }

  /**
   * Le plan s'arrête avant d'avoir eu lieu (`not_enough`, annulé, retiré, tablée retombée, qui pose parti) : chaque place
   * encore active est prévenue. Un plan fini (`over`) ne prévient personne. `skip` : qui vient d'agir, ou la personne
   * suspendue ou supprimée qui a causé l'arrêt.
   */
  async ended(plan: Pick<PlanRecord, 'id' | 'startsAt'>, to: PlanStatus, reason: PlanEndReason | null, seats: readonly PlanSeatRecord[], skip: string | null): Promise<void> {
    if (!isPlanTerminal(to) || to === 'ended' || reason === 'over') return;
    const vars = { planId: plan.id, step: reason ?? 'not_enough', expiresAt: plan.startsAt };
    for (const s of seats) if (isActiveSeat(s.status) && s.userId !== skip) await this.notifier.notify(s.userId, 'plan_ended_early', vars);
  }

  /** Un message dans le chat du plan : les autres places confirmées. */
  async message(planId: string, authorId: string, seats: readonly PlanSeatRecord[]): Promise<void> {
    for (const s of seats) {
      if (s.status === 'confirmed' && s.userId !== authorId) await this.notifier.notify(s.userId, 'plan_message', { planId, about: authorId });
    }
  }

  /** Le lendemain, 10 h : « C’était comment ? » pour chaque place restée confirmée. */
  async after(planId: string, seats: readonly PlanSeatRecord[]): Promise<void> {
    for (const s of seats) if (s.status === 'confirmed' && s.confirmedAt) await this.notifier.notify(s.userId, 'plan_after', { planId });
  }
}
