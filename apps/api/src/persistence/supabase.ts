import { createClient } from '@supabase/supabase-js';

import type { Database, Db } from './database.types';

/** Client unique avec la clé service : l'API est le seul écrivain de la base. */
export function createServiceClient(url: string, serviceRoleKey: string): Db {
  return createClient<Database>(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

interface PgError {
  code?: string;
  message: string;
}

/** Lève une erreur technique si la requête a échoué (le filtre global la transforme en `internal`). */
export function check(error: PgError | null, what: string): void {
  if (error) throw new Error(`${what} : ${error.message}`);
}

/** Violation d'unicité Postgres. */
export const isUniqueViolation = (error: PgError | null): boolean => error?.code === '23505';

/** Normalise un timestamptz Postgres (« …+00:00 », microsecondes) au format ISO de JavaScript. */
export const iso = (value: string): string => new Date(value).toISOString();
export const isoOrNull = (value: string | null): string | null => (value === null ? null : iso(value));

/** Taille des lots d'un `in (…)` : la liste voyage dans l'adresse de PostgREST (longueur bornée). */
export const IN_CHUNK = 200;
/** Découpe une liste (dédoublonnée) en lots pour des `in (…)` successifs. */
export function inChunks<T>(items: readonly T[], size = IN_CHUNK): T[][] {
  const list = [...new Set(items)];
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** Lignes rendues au plus par une requête PostgREST (`max_rows` de Supabase). */
export const PAGE_ROWS = 1000;

/**
 * Lit toutes les lignes d'une requête, page par page (`range`), au-delà du plafond de PostgREST. La requête doit avoir
 * un ordre stable (clé primaire). `cap` borne la lecture (un dépassement est une erreur, jamais une troncature muette).
 */
export async function readAll<R>(page: (from: number, to: number) => PromiseLike<{ data: R[] | null; error: PgError | null }>, what: string, cap = 100_000): Promise<R[]> {
  const out: R[] = [];
  for (let from = 0; ; from += PAGE_ROWS) {
    const { data, error } = await page(from, from + PAGE_ROWS - 1);
    check(error, what);
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < PAGE_ROWS) return out;
    if (out.length >= cap) throw new Error(`${what} : plus de ${cap} lignes`);
  }
}
