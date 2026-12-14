import type { StarGrant } from '@blowy/domain';
import type { Db } from '../../../persistence/database.types';
import { check } from '../../../persistence/supabase';
import type { StarGrantsRepository } from '../ports';

const PAGE = 1000;

/** `star_grants` : la clé primaire (personne, clé) fait l'idempotence ; `ignoreDuplicates` rend les lignes ajoutées seules. */
export class SupabaseStarGrants implements StarGrantsRepository {
  constructor(private readonly client: Db) {}

  async grant(userId: string, grants: readonly StarGrant[], at: string): Promise<number> {
    const rows = grants.filter((g) => g.stars > 0).map((g) => ({ user_id: userId, key: g.key, stars: g.stars, created_at: at }));
    if (rows.length === 0) return 0;
    const { data, error } = await this.client.from('star_grants').upsert(rows, { onConflict: 'user_id,key', ignoreDuplicates: true }).select('stars');
    // Personne supprimée entre-temps (clé étrangère) : rien à compter.
    if (error?.code === '23503') return 0;
    check(error, 'gains d’étoiles');
    return (data ?? []).reduce((n, r) => n + r.stars, 0);
  }

  async total(userId: string): Promise<number> {
    let n = 0;
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.client.from('star_grants').select('stars').eq('user_id', userId).order('key').range(from, from + PAGE - 1);
      check(error, 'total d’étoiles');
      for (const r of data ?? []) n += r.stars;
      if ((data ?? []).length < PAGE) return n;
    }
  }

  async profilesAfter(afterId: string | null, limit: number): Promise<string[]> {
    let q = this.client.from('profiles').select('id');
    if (afterId !== null) q = q.gt('id', afterId);
    const { data, error } = await q.order('id').limit(limit);
    check(error, 'comptes à reprendre (étoiles)');
    return (data ?? []).map((r) => r.id);
  }
}
