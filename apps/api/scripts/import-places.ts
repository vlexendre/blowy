/**
 * Import OpenStreetMap des lieux publics (ADR 0001 §7 ; France entière le 10/12). N'écrit dans AUCUNE base : il produit
 * des fichiers à relire, puis le SQL s'applique à la main (`psql -f`), d'abord en local. Les lieux sont `draft` : l'équipe
 * les valide dans l'administration (« Lieux »), jamais automatiquement.
 *
 *   pnpm --filter @blowy/api places:import paris                 une ville de lancement (cadre autour du centre)
 *   pnpm --filter @blowy/api places:import --dept 75             un département
 *   pnpm --filter @blowy/api places:import --all                 les 101 départements, un par un
 *
 * Options : `--out <dossier>` (défaut `./places-import`), `--from <fichier.json>` (rejouer une réponse Overpass déjà
 * téléchargée, avec une ville ou `--dept`), `--pause <secondes>` entre deux appels Overpass (défaut 30).
 * Reprise (`--all`) : un département dont `<dept>.overpass.json` existe déjà n'est pas retéléchargé (ses fichiers de
 * lieux sont refaits). Sorties par département : `<dept>.overpass.json`, `<dept>.places.json`, `<dept>.places.sql`
 * (rejouable : un lieu déjà importé, même `source, source_ref`, n'est pas touché).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEPARTEMENT_RE, PLAN_CITIES, type PlanCity } from '@blowy/domain';
import { DEPARTEMENTS, type OverpassElement, overpassDepartementQuery, overpassQuery, placesFromOverpass, placesSql } from '../src/modules/plans/infrastructure/osm-import';

/** Serveurs Overpass publics, essayés à tour de rôle (OVERPASS_URL : un ou plusieurs, séparés par des virgules). */
const OVERPASS_URLS = (
  process.env.OVERPASS_URL ??
  'https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter,https://maps.mail.ru/osm/tools/overpass/api/interpreter'
)
  .split(',')
  .map((u) => u.trim())
  .filter(Boolean);
const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 8;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Interroge Overpass. Serveur surchargé (429, 5xx) ou coupure réseau : passe au serveur suivant
 * et réessaie en attendant de plus en plus (30 s, 60 s… jusqu'à 5 min), huit essais au plus.
 */
async function overpass(query: string): Promise<{ elements: OverpassElement[] }> {
  let last = '';
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const url = OVERPASS_URLS[attempt % OVERPASS_URLS.length]!;
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'minimoa-places-import' }, body: `data=${encodeURIComponent(query)}` });
      if (res.ok) return (await res.json()) as { elements: OverpassElement[] };
      last = `${new URL(url).host} a répondu ${res.status}`;
      if (!RETRYABLE.has(res.status)) throw new Error(`Overpass : ${last}`);
    } catch (e) {
      if (e instanceof Error && e.message.startsWith('Overpass :')) throw e;
      last = `${new URL(url).host} injoignable (${e instanceof Error ? e.message : String(e)})`;
    }
    const wait = Math.min(30_000 * (attempt + 1), 300_000);
    console.warn(`${last} : nouvel essai dans ${wait / 1000} s (essai ${attempt + 2}/${MAX_ATTEMPTS})`);
    await sleep(wait);
  }
  throw new Error(`Overpass : ${last}, abandon après ${MAX_ATTEMPTS} essais. Relance la commande : elle reprend là où elle s'est arrêtée.`);
}

function write(out: string, key: string, label: string, elements: readonly OverpassElement[], scope: PlanCity | { departement: string }): void {
  const places = placesFromOverpass(elements, scope);
  writeFileSync(resolve(out, `${key}.places.json`), `${JSON.stringify(places, null, 2)}\n`);
  writeFileSync(resolve(out, `${key}.places.sql`), placesSql(places, label));
  const byKind = places.reduce<Record<string, number>>((m, p) => ((m[p.kind] = (m[p.kind] ?? 0) + 1), m), {});
  const communes = new Set(places.map((p) => p.city)).size;
  console.log(`${label} : ${places.length} lieux, ${communes} communes (${Object.entries(byKind).map(([k, n]) => `${k} ${n}`).join(', ')})`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const opt = (name: string): string | undefined => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const out = resolve(opt('--out') ?? 'places-import');
  const from = opt('--from');
  const pause = Number(opt('--pause') ?? 30) * 1000;
  const dept = opt('--dept')?.toUpperCase();
  const all = args.includes('--all');
  const city = args[0] && !args[0].startsWith('--') ? (args[0] as PlanCity) : undefined;
  mkdirSync(out, { recursive: true });

  if (city) {
    if (!(PLAN_CITIES as readonly string[]).includes(city)) throw new Error(`ville inconnue : ${city} (${PLAN_CITIES.join(', ')}), ou --dept / --all`);
    const raw = from ? (JSON.parse(readFileSync(from, 'utf8')) as { elements: OverpassElement[] }) : await overpass(overpassQuery(city));
    if (!from) writeFileSync(resolve(out, `${city}.overpass.json`), JSON.stringify(raw));
    write(out, city, city, raw.elements, city);
    return;
  }
  const depts = all ? DEPARTEMENTS : dept ? [dept] : [];
  if (depts.length === 0 || depts.some((d) => !DEPARTEMENT_RE.test(d))) {
    console.error(`Usage : import-places <${PLAN_CITIES.join('|')}> | --dept <01…95|2A|2B|971…976> | --all  [--out dossier] [--from fichier.json] [--pause secondes]`);
    process.exit(2);
  }
  let fetched = 0;
  for (const d of depts) {
    const file = resolve(out, `${d}.overpass.json`);
    let raw: { elements: OverpassElement[] };
    if (from && depts.length === 1) raw = JSON.parse(readFileSync(from, 'utf8')) as { elements: OverpassElement[] };
    else if (existsSync(file)) raw = JSON.parse(readFileSync(file, 'utf8')) as { elements: OverpassElement[] };
    else {
      if (fetched > 0) await sleep(pause);
      raw = await overpass(overpassDepartementQuery(d));
      writeFileSync(file, JSON.stringify(raw));
      fetched += 1;
    }
    write(out, d, `département ${d}`, raw.elements, { departement: d });
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
