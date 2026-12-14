import { Inject, Injectable } from '@nestjs/common';
import type { Clock } from '../../../shared/clock';
import { DomainError, errorText } from '../../../shared/errors';
import { BLOCKS, CLOCK, IDS, LINKS, PETS, PROFILES } from '../../../shared/tokens';
import type { Species } from '@blowy/domain';
import type { PetsRepository } from '../../pets/ports';
import type { Ids } from '../../../shared/ids';
import { leaveGroupsSharedWith } from '../../groups/application/group-exits';
import type { GroupMembersRepository, GroupMessagesRepository } from '../../groups/ports';
import { GROUP_MEMBERS, GROUP_MESSAGES } from '../../groups/tokens';
import type { LinksRepository } from '../../links/ports';
import type { Profile, ProfilesRepository } from '../../me/ports';
import { type Locale, formatDate, plansText } from '@blowy/content';
import { PlanExits } from '../../plans/application/plan-exits';
import type { PlansRepository } from '../../plans/ports';
import { PLANS } from '../../plans/tokens';
import type { BlocksRepository } from '../ports';

export interface BlockedPerson {
  userId: string;
  displayName: string;
  kind?: 'person' | 'plan';
  /** Jour du blocage (W-D4 : « Bloqué le 2 décembre ») ; une personne connue seulement. */
  blockedAt?: string;
  /** L'espèce de son minimoa (médaillon de W-D4) ; une personne connue seulement. */
  species?: Species;
}

/** Bloquer coupe tout : le lien est archivé, la personne disparaît des rencontres (dans les deux sens), on quitte les groupes et les tablées partagés. */
@Injectable()
export class Blocks {
  constructor(
    @Inject(BLOCKS) private readonly blocks: BlocksRepository,
    @Inject(LINKS) private readonly links: LinksRepository,
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(GROUP_MEMBERS) private readonly groupMembers: GroupMembersRepository,
    @Inject(GROUP_MESSAGES) private readonly groupMessages: GroupMessagesRepository,
    @Inject(IDS) private readonly ids: Ids,
    @Inject(PlanExits) private readonly planExits: PlanExits,
    @Inject(PLANS) private readonly plans: PlansRepository,
    @Inject(PETS) private readonly pets: PetsRepository,
  ) {}

  /** `viaPlan` : bloqué depuis une tablée par la clé d'une place (identité jamais révélée : `list` le montre sans prénom). */
  async block(userId: string, targetId: string, viaPlan: { planId: string } | null = null): Promise<void> {
    if (userId === targetId) throw new DomainError('invalid', errorText('blockSelf'));
    if (!(await this.profiles.findById(targetId))) throw new DomainError('not_found', errorText('personNotFound'));
    const me = await this.profiles.findById(userId);
    await this.blocks.add({
      blocker: userId,
      blocked: targetId,
      createdAt: this.clock.now().toISOString(),
      ...(viaPlan ? { viaPlan: true, viaPlanId: viaPlan.planId, ref: this.ids.uuid() } : {}),
    });
    const [a, b] = userId < targetId ? [userId, targetId] : [targetId, userId];
    const link = await this.links.findBetween(a, b);
    if (link && link.status !== 'archived') await this.links.save({ ...link, status: 'archived' });
    // Groupes (spéc §26) : celui qui bloque quitte les groupes qu'ils partagent.
    if (me) await leaveGroupsSharedWith({ members: this.groupMembers, messages: this.groupMessages, ids: this.ids }, me, targetId, this.clock.now().toISOString());
    // Plans (ADR 0001 §6) : à une table partagée, qui bloque part ; s'il a posé le plan, la place de l'autre est retirée.
    await this.planExits.onBlock(userId, targetId);
  }

  /** `targetId` : la personne, ou la référence opaque d'un blocage fait depuis une tablée. */
  async unblock(userId: string, targetId: string): Promise<void> {
    const viaPlan = (await this.blocks.listBy(userId)).find((b) => b.viaPlan && b.ref === targetId);
    await this.blocks.remove(userId, viaPlan ? viaPlan.blocked : targetId);
  }

  async list(userId: string, locale: Locale = 'fr'): Promise<BlockedPerson[]> {
    const rows = await this.blocks.listBy(userId);
    const known = rows.filter((r) => !r.viaPlan);
    const profiles = new Map((await this.profiles.findByIds(known.map((r) => r.blocked))).map((p): [string, Profile] => [p.id, p]));
    const plans = new Map((await this.plans.findMany(rows.flatMap((r) => (r.viaPlan && r.viaPlanId ? [r.viaPlanId] : [])))).map((p) => [p.id, p]));
    const species = new Map((await this.pets.findByOwners(known.map((r) => r.blocked))).map((p) => [p.ownerId, p.species]));
    const t = plansText.in(locale).blocked;
    return rows.flatMap((r): BlockedPerson[] => {
      if (r.viaPlan) {
        // Depuis une tablée : ni prénom ni visage ; le titre du plan seulement s'il n'a pas été retiré.
        if (!r.ref) return [];
        const plan = r.viaPlanId ? plans.get(r.viaPlanId) : undefined;
        const date = formatDate(locale, new Date(r.createdAt), { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' });
        const titled = plan && plan.status !== 'removed' && plan.titleReview !== 'removed';
        return [{ userId: r.ref, displayName: titled ? t.ofPlan(plan.title, date) : t.ofPlanOn(date), kind: 'plan' }];
      }
      const p = profiles.get(r.blocked);
      const kind = species.get(r.blocked);
      return p ? [{ userId: p.id, displayName: p.displayName, blockedAt: r.createdAt, ...(kind ? { species: kind } : {}) }] : [];
    });
  }
}
