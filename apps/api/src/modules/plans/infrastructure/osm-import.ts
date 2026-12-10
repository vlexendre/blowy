/**
 * Import OpenStreetMap des lieux (ADR 0001 §7) : requête Overpass d'une ville, objets → lieux `draft` (jamais `listed` :
 * chaque lieu est relu à la main dans l'administration), fichier SQL rejouable (`on conflict do nothing`, clé
 * `source, source_ref`). Données © les contributeurs d'OpenStreetMap, licence ODbL : la mention suit les lieux affichés.
 * Ce module n'écrit dans aucune base ; le script `scripts/import-places.ts` produit des fichiers à relire.
 */
import { createHash } from 'node:crypto';
import { type PlanCity, PLAN_CITY_AREAS, type PlaceKind, cellOf, osmPlaceKind, planCityOfZone, zoneOfPoint } from '@blowy/domain';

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
  city: PlanCity;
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

/** Requête Overpass des types listés par l'ADR (lieux publics nommés). */
export function overpassQuery(city: PlanCity): string {
  const bbox = cityBbox(city).join(',');
  return `[out:json][timeout:180];
(
  nwr["amenity"~"^(bar|pub|biergarten|cafe|restaurant|cinema|marketplace)$"]["name"](${bbox});
  nwr["tourism"="museum"]["name"](${bbox});
  nwr["leisure"~"^(park|garden)$"]["name"](${bbox});
  nwr["place"="square"]["name"](${bbox});
  way["highway"="pedestrian"]["name"~"^Place "](${bbox});
);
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

/** Objets Overpass → lieux de la ville demandée (les autres villes et les types non listés sont écartés), sans doublon. */
export function placesFromOverpass(elements: readonly OverpassElement[], city: PlanCity): ImportedPlace[] {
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
    const zone = zoneOfPoint({ lat, lng });
    if (!zone || planCityOfZone(zone) !== city) continue;
    const sourceRef = `${e.type}/${e.id}`;
    if (out.has(sourceRef)) continue;
    out.set(sourceRef, { id: stableId(sourceRef), zoneId: zone.id, city, name, kind, street: clean(tags['addr:street'], 160), lat, lng, cell: cellOf({ lat, lng }), sourceRef });
  }
  return [...out.values()].sort((a, b) => a.zoneId.localeCompare(b.zoneId) || a.name.localeCompare(b.name, 'fr'));
}

const q = (s: string | null): string => (s === null ? 'null' : `'${s.replace(/'/g, "''")}'`);

/** SQL rejouable : lieux `draft`, source `osm` ; un lieu déjà importé (même référence) n'est pas touché. */
export function placesSql(places: readonly ImportedPlace[], city: PlanCity): string {
  const lines = places.map(
    (p) =>
      `  (${q(p.id)}, ${q(p.zoneId)}, ${q(city)}, ${q(p.name)}, ${q(p.kind)}, ${q(p.street)}, ${p.lat}, ${p.lng}, ${q(p.cell)}, 'Europe/Paris', 'osm', ${q(p.sourceRef)}, 'draft')`,
  );
  return [
    `-- Lieux OpenStreetMap de ${city} (${places.length}), à relire dans l'administration avant toute validation.`,
    '-- Données © les contributeurs d’OpenStreetMap, licence ODbL (https://www.openstreetmap.org/copyright).',
    '-- Jamais validés ici : statut draft. Rejouable : un lieu déjà importé (source, source_ref) n’est pas touché.',
    'begin;',
    ...(lines.length === 0
      ? []
      : [
          'insert into public.places (id, zone_id, city, name, kind, street, lat, lng, cell, timezone, source, source_ref, status) values',
          `${lines.join(',\n')}`,
          "on conflict (source, source_ref) where source_ref is not null do nothing;",
        ]),
    'commit;',
    '',
  ].join('\n');
}
