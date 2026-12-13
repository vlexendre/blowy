/** Les étoiles : registre des gains (`star_grants`), une ligne par (personne, clé). */
import type { StarGrant } from '@blowy/domain';

export const STAR_GRANTS = Symbol('STAR_GRANTS');

export interface StarGrantsRepository {
  /** Écrit les gains absents (la clé fait l'idempotence) ; rend les étoiles réellement ajoutées. */
  grant(userId: string, grants: readonly StarGrant[], at: string): Promise<number>;
  /** Total des étoiles d'une personne. */
  total(userId: string): Promise<number>;
  /** Identifiants des comptes, par ordre croissant après `afterId` (reprise de l'historique, par pages). */
  profilesAfter(afterId: string | null, limit: number): Promise<string[]>;
}
