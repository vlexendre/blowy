/**
 * Import OpenStreetMap des lieux (ADR 0001 §7 ; France entière le 10/12) : requête Overpass d'une ville de lancement ou
 * d'un département, objets → lieux `draft` (jamais `listed` :
 * chaque lieu est relu à la main dans l'administration), fichier SQL rejouable (`on conflict do nothing`, clé
 * `source, source_ref`). Données © les contributeurs d'OpenStreetMap, licence ODbL : la mention suit les lieux affichés.
 * Ce module n'écrit dans aucune base ; le script `scripts/import-places.ts` produit des fichiers à relire.
 */
import { createHash } from 'node:crypto';
import {
  DEPARTEMENT_RE,
  type PlanCity,
  PLAN_CITY_AREAS,
  type PlaceKind,
  cellOf,
  citySlug,
  departementOfPostcode,
  osmPlaceKind,
  planCityOfZone,
  zoneOfPoint,
  zoneOfPostalCode,
} from '@blowy/domain';

export interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export interface ImportedPlace {
  id: string;
  zoneId: string;
  /** Commune (slug) ; une ville de lancement garde son identifiant (`paris`). */
  city: string;
  departement: string;
  name: string;
  kind: PlaceKind;
  street: string | null;
  lat: number;
  lng: number;
  cell: string;
  sourceRef: string;
}

/** Cadre (sud, ouest, nord, est) autour du centre d'une ville. */
export function cityBbox(city: PlanCity): [number, number, number, number] {
  const { center, radiusKm } = PLAN_CITY_AREAS[city];
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((center.lat * Math.PI) / 180));
  const r = (n: number) => Math.round(n * 10000) / 10000;
  return [r(center.lat - dLat), r(center.lng - dLng), r(center.lat + dLat), r(center.lng + dLng)];
}

/** Les types listés par l'ADR (lieux publics nommés), dans un cadre ou une zone Overpass (`(area.d)`). */
const selectors = (scope: string): string => `(
  nwr["amenity"~"^(bar|pub|biergarten|cafe|restaurant|cinema|marketplace)$"]["name"]${scope};
  nwr["tourism"="museum"]["name"]${scope};
  nwr["leisure"~"^(park|garden)$"]["name"]${scope};
  nwr["place"="square"]["name"]${scope};
  way["highway"="pedestrian"]["name"~"^Place "]${scope};
);`;

/** Requête Overpass d'une ville de lancement (son cadre). */
export function overpassQuery(city: PlanCity): string {
  return `[out:json][timeout:180];
${selectors(`(${cityBbox(city).join(',')})`)}
out center tags;`;
}

/** Les départements français (codes INSEE), dans l'ordre : 01 à 95 (2A, 2B pour la Corse), puis 971 à 976. */
export const DEPARTEMENTS: readonly string[] = [
  ...Array.from({ length: 95 }, (_, i) => String(i + 1).padStart(2, '0')).flatMap((d) => (d === '20' ? ['2A', '2B'] : [d])),
  '971',
  '972',
  '973',
  '974',
  '976',
];

/** Requête Overpass d'un département (limite administrative, code INSEE). */
export function overpassDepartementQuery(departement: string): string {
  if (!DEPARTEMENT_RE.test(departement)) throw new Error(`département inconnu : ${departement}`);
  return `[out:json][timeout:600];
area["boundary"="administrative"]["admin_level"~"^(4|6)$"]["ref:INSEE"="${departement}"]->.d;
${selectors('(area.d)')}
out center tags;`;
}

/** Identifiant stable tiré de la référence OpenStreetMap (un import rejoué donne les mêmes identifiants). */
export function stableId(sourceRef: string): string {
  const h = createHash('sha1').update(`osm:${sourceRef}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((Number.parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

const clean = (s: string | undefined, max: number): string | null => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : null;
};

/**
 * Objets Overpass → lieux d'une ville de lancement (`PlanCity`) ou d'un département (`{ departement }`), sans doublon ;
 * les types non listés et les lieux d'ailleurs sont écartés. Un lieu a toujours une zone (quartier de la liste, sinon son
 * code postal : `cp-38000`) et une commune (celle du quartier, sinon `addr:city`) : sans eux, il est écarté.
 */
export function placesFromOverpass(elements: readonly OverpassElement[], scope: PlanCity | { departement: string }): ImportedPlace[] {
  const out = new Map<string, ImportedPlace>();
  for (const e of elements) {
    // Entrée lue d'un fichier : rien n'est supposé (type, identifiant entier, coordonnées finies).
    if (e.type !== 'node' && e.type !== 'way' && e.type !== 'relation') continue;
    if (!Number.isSafeInteger(e.id) || e.id <= 0) continue;
    const tags = e.tags && typeof e.tags === 'object' ? e.tags : {};
    const kind = osmPlaceKind(tags);
    const lat = e.lat ?? e.center?.lat;
    const lng = e.lon ?? e.center?.lon;
    const name = clean(tags.name, 120);
    if (!kind || typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || !name) continue;
    const postcode = clean(tags['addr:postcode'], 10);
    const listed = zoneOfPoint({ lat, lng });
    const zone = listed ?? (postcode ? zoneOfPostalCode(postcode) : null);
    if (!zone) continue;
    const launch = planCityOfZone(listed);
    const commune = launch ?? (listed ? citySlug(listed.city) : citySlug(clean(tags['addr:city'], 80) ?? ''));
    if (!commune) continue;
    const departement = (postcode ? departementOfPostcode(postcode) : null) ?? (typeof scope === 'string' ? null : scope.departement);
    if (typeof scope === 'string') {
      if (launch !== scope) continue;
    } else if (departement !== scope.departement) continue;
    const sourceRef = `${e.type}/${e.id}`;
    if (out.has(sourceRef)) continue;
    out.set(sourceRef, {
      id: stableId(sourceRef),
      zoneId: zone.id,
      city: commune,
      departement: departement ?? LAUNCH_DEPARTEMENT[scope as PlanCity],
      name,
      kind,
      street: clean(tags['addr:street'], 160),
      lat,
      lng,
      cell: cellOf({ lat, lng }),
      sourceRef,
    });
  }
  return [...out.values()].sort((a, b) => a.city.localeCompare(b.city) || a.zoneId.localeCompare(b.zoneId) || a.name.localeCompare(b.name, 'fr'));
}

const LAUNCH_DEPARTEMENT: Readonly<Record<PlanCity, string>> = { paris: '75', lyon: '69', marseille: '13', bordeaux: '33', lille: '59' };

/** Fuseau d'un département : la métropole et la Corse à Paris ; les départements d'outre-mer, le leur. */
const DOM_TZ: Readonly<Record<string, string>> = { '971': 'America/Guadeloupe', '972': 'America/Martinique', '973': 'America/Cayenne', '974': 'Indian/Reunion', '976': 'Indian/Mayotte' };
export const timezoneOf = (departement: string): string => DOM_TZ[departement] ?? 'Europe/Paris';

const q = (s: string | null): string => (s === null ? 'null' : `'${s.replace(/'/g, "''")}'`);

/** SQL rejouable : lieux `draft`, source `osm` ; un lieu déjà importé (même référence) n'est pas touché. */
export function placesSql(places: readonly ImportedPlace[], label: string): string {
  const lines = places.map(
    (p) =>
      `  (${q(p.id)}, ${q(p.zoneId)}, ${q(p.city)}, ${q(p.departement)}, ${q(p.name)}, ${q(p.kind)}, ${q(p.street)}, ${p.lat}, ${p.lng}, ${q(p.cell)}, ${q(timezoneOf(p.departement))}, 'osm', ${q(p.sourceRef)}, 'draft')`,
  );
  return [
    `-- Lieux OpenStreetMap : ${label} (${places.length}), à relire dans l'administration avant toute validation.`,
    '-- Données © les contributeurs d’OpenStreetMap, licence ODbL (https://www.openstreetmap.org/copyright).',
    '-- Jamais validés ici : statut draft. Rejouable : un lieu déjà importé (source, source_ref) n’est pas touché.',
    'begin;',
    ...(lines.length === 0
      ? []
      : [
          'insert into public.places (id, zone_id, city, departement, name, kind, street, lat, lng, cell, timezone, source, source_ref, status) values',
          `${lines.join(',\n')}`,
          "on conflict (source, source_ref) where source_ref is not null do nothing;",
        ]),
    'commit;',
    '',
  ].join('\n');
}
