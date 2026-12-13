import type { StarGrant } from '@blowy/domain';
import type { MemoryDb } from '../../../persistence/memory-db';
import type { StarGrantsRepository } from '../ports';

const k = (userId: string, key: string): string => `${userId}|${key}`;

export class MemoryStarGrants implements StarGrantsRepository {
  constructor(private readonly db: MemoryDb) {}

  async grant(userId: string, grants: readonly StarGrant[], at: string): Promise<number> {
    // Comme la clé étrangère : rien pour une personne qui n'existe plus.
    if (!this.db.profiles.has(userId)) return 0;
    let added = 0;
    for (const g of grants) {
      if (g.stars <= 0 || this.db.starGrants.has(k(userId, g.key))) continue;
      this.db.starGrants.set(k(userId, g.key), { stars: g.stars, at });
      added += g.stars;
    }
    return added;
  }

  async total(userId: string): Promise<number> {
    let n = 0;
    for (const [key, g] of this.db.starGrants) if (key.startsWith(`${userId}|`)) n += g.stars;
    return n;
  }

  async profilesAfter(afterId: string | null, limit: number): Promise<string[]> {
    return [...this.db.profiles.keys()].filter((id) => afterId === null || id > afterId).sort().slice(0, limit);
  }
}
