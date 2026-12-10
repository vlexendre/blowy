/**
 * Import OpenStreetMap des lieux d'une ville (ADR 0001 §7) : `pnpm --filter @blowy/api places:import <ville>`.
 * Interroge Overpass (ou lit `--from <fichier.json>` déjà téléchargé), écrit dans `--out <dossier>` (défaut :
 * `./places-import`) `<ville>.places.json` et `<ville>.places.sql`, à relire. N'écrit dans AUCUNE base : appliquer le
 * SQL à une base locale à la main (`psql -f`) ; jamais contre une base distante sans relecture. Les lieux sont `draft` :
 * l'équipe les valide un par un dans l'administration (« Lieux »).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PLAN_CITIES, type PlanCity } from '@blowy/domain';
import { type OverpassElement, overpassQuery, placesFromOverpass, placesSql } from '../src/modules/plans/infrastructure/osm-import';

const OVERPASS_URL = process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const city = args[0] as PlanCity | undefined;
  if (!city || !(PLAN_CITIES as readonly string[]).includes(city)) {
    console.error(`Usage : import-places <${PLAN_CITIES.join('|')}> [--from fichier.json] [--out dossier]`);
    process.exit(2);
  }
  const opt = (name: string): string | undefined => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const from = opt('--from');
  const out = resolve(opt('--out') ?? 'places-import');
  let elements: OverpassElement[];
  if (from) {
    elements = (JSON.parse(readFileSync(from, 'utf8')) as { elements: OverpassElement[] }).elements;
  } else {
    const res = await fetch(OVERPASS_URL, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'minimoa-places-import' }, body: `data=${encodeURIComponent(overpassQuery(city))}` });
    if (!res.ok) throw new Error(`Overpass a répondu ${res.status}`);
    const raw = (await res.json()) as { elements: OverpassElement[] };
    elements = raw.elements;
    mkdirSync(out, { recursive: true });
    writeFileSync(resolve(out, `${city}.overpass.json`), JSON.stringify(raw));
  }
  const places = placesFromOverpass(elements, city);
  mkdirSync(out, { recursive: true });
  writeFileSync(resolve(out, `${city}.places.json`), `${JSON.stringify(places, null, 2)}\n`);
  writeFileSync(resolve(out, `${city}.places.sql`), placesSql(places, city));
  const byKind = places.reduce<Record<string, number>>((m, p) => ((m[p.kind] = (m[p.kind] ?? 0) + 1), m), {});
  console.log(`${city} : ${places.length} lieux (${Object.entries(byKind).map(([k, n]) => `${k} ${n}`).join(', ')}) → ${out}`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
