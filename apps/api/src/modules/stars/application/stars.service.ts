import { Inject, Injectable } from '@nestjs/common';
import { type CareAction, type StarGrant, careGrant, seanceGrants, testGrants } from '@blowy/domain';
import type { Clock } from '../../../shared/clock';
import { CLOCK } from '../../../shared/tokens';
import { STAR_GRANTS, type StarGrantsRepository } from '../ports';

/**
 * Les étoiles (pur côté règles : `packages/domain/src/stars.ts`) : chaque gain s'écrit avec sa clé, juste après
 * l'action qu'il accompagne ; la même clé ne rapporte jamais deux fois (reprise de l'historique comprise).
 */
@Injectable()
export class Stars {
  constructor(
    @Inject(STAR_GRANTS) private readonly grants: StarGrantsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  private write(userId: string, list: readonly StarGrant[]): Promise<number> {
    return this.grants.grant(userId, list, this.clock.now().toISOString());
  }

  /** Geste de soin accepté : 10, une fois par geste et par jour ; rend les étoiles ajoutées (0 si déjà compté). */
  care(userId: string, action: CareAction, day: string): Promise<number> {
    return this.write(userId, [careGrant(action, day)]);
  }

  /** Réponses du jour réellement écrites (« je passe » exclu par l'appelant). */
  seance(userId: string, day: string, questionIds: readonly string[]): Promise<number> {
    return this.write(userId, seanceGrants(day, questionIds));
  }

  /** Réponses à un passage du test (`passage` : l'instant de ses observations). */
  test(userId: string, passage: string, questionIds: readonly string[]): Promise<number> {
    return this.write(userId, testGrants(passage, questionIds));
  }

  history(userId: string, list: readonly StarGrant[]): Promise<number> {
    return this.write(userId, list);
  }

  total(userId: string): Promise<number> {
    return this.grants.total(userId);
  }
}
