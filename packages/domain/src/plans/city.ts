/**
 * Les cinq villes de lancement (docs/adr/0001-plans.md §7) : la ville d'une zone, et le cercle qui couvre chaque ville
 * (recherche des plans et des lieux par cellules). Pur.
 */
import type { Zone } from '../quartiers';
import { type GeoPoint, distanceKm } from '../vision';
import { PLAN_CITIES as PLAN_CITIES_ORDER, type PlanCity, isPlanCity } from './model';

/** Centre et rayon de chaque ville (km) : couvrent tous ses quartiers de la liste. */
export const PLAN_CITY_AREAS: Readonly<Record<PlanCity, { center: GeoPoint; radiusKm: number }>> = {
  paris: { center: { lat: 48.8566, lng: 2.3522 }, radiusKm: 9 },
  lyon: { center: { lat: 45.764, lng: 4.8357 }, radiusKm: 8 },
  marseille: { center: { lat: 43.2965, lng: 5.3698 }, radiusKm: 12 },
  bordeaux: { center: { lat: 44.8378, lng: -0.5792 }, radiusKm: 8 },
  lille: { center: { lat: 50.6292, lng: 3.0573 }, radiusKm: 8 },
};

/** La ville de lancement d'une zone (« Paris » → `paris`) ; null hors des cinq villes. */
export function planCityOfZone(zone: Pick<Zone, 'city'> | null): PlanCity | null {
  if (!zone) return null;
  const id = zone.city
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
  return isPlanCity(id) ? id : null;
}

// ── Villes ouvertes (France entière, ouvertes par réglage) ──────────────────────
/**
 * Une ville où les plans sont ouverts : identifiant (slug de la commune, `saint-etienne`), nom français, département
 * (code INSEE : `75`, `2A`, `974`), centre et rayon (km) qui couvrent la recherche des plans. La liste vient de la base
 * (`open_cities`, gérée dans l'administration) ; le domaine la reçoit en paramètre.
 */
export interface OpenCity {
  id: string;
  name: string;
  departement: string;
  center: GeoPoint;
  radiusKm: number;
}

/** Identifiant de ville : minuscules, chiffres et tirets (slug de la commune). */
export const CITY_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Code de département : 01 à 95, 2A, 2B, 971 à 976. */
export const DEPARTEMENT_RE = /^(?:0[1-9]|1[0-9]|2[1-9]|[3-8][0-9]|9[0-5]|2A|2B|97[1-6])$/;

const LAUNCH_NAMES: Readonly<Record<PlanCity, { name: string; departement: string }>> = {
  paris: { name: 'Paris', departement: '75' },
  lyon: { name: 'Lyon', departement: '69' },
  marseille: { name: 'Marseille', departement: '13' },
  bordeaux: { name: 'Bordeaux', departement: '33' },
  lille: { name: 'Lille', departement: '59' },
};

/** Les cinq villes de lancement, ouvertes par défaut (et liste de repli si la base ne répond pas). */
export const LAUNCH_CITIES: readonly OpenCity[] = PLAN_CITIES_ORDER.map((id) => ({ id, ...LAUNCH_NAMES[id], center: PLAN_CITY_AREAS[id].center, radiusKm: PLAN_CITY_AREAS[id].radiusKm }));

/** Slug d'une commune (« Saint-Étienne » → `saint-etienne`, « L'Haÿ-les-Roses » → `l-hay-les-roses`). */
export function citySlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/** Département d'un code postal français (`75011` → `75`, `20000` → `2A`, `20200` → `2B`, `97400` → `974`) ; null sinon. */
export function departementOfPostcode(raw: string): string | null {
  const cp = raw.replace(/\s+/g, '');
  if (!/^\d{5}$/.test(cp)) return null;
  if (cp.startsWith('97')) return DEPARTEMENT_RE.test(cp.slice(0, 3)) ? cp.slice(0, 3) : null;
  if (cp.startsWith('20')) return Number(cp) < 20200 ? '2A' : '2B';
  const d = cp.slice(0, 2);
  return DEPARTEMENT_RE.test(d) ? d : null;
}

/** La ville ouverte qui couvre un point (la plus proche dont il est dans le rayon) ; null hors de toutes. */
export function openCityOfPoint(cities: readonly OpenCity[], p: GeoPoint | null): OpenCity | null {
  if (!p) return null;
  let best: { city: OpenCity; km: number } | null = null;
  for (const c of cities) {
    const km = distanceKm(p, c.center);
    if (km <= c.radiusKm && (!best || km < best.km)) best = { city: c, km };
  }
  return best?.city ?? null;
}

/** La ville ouverte la plus proche d'un point (sans point : Paris si elle est ouverte, sinon la première) ; null si la liste est vide. */
export function nearestOpenCity(cities: readonly OpenCity[], p: GeoPoint | null): OpenCity | null {
  if (cities.length === 0) return null;
  if (!p) return cities.find((c) => c.id === 'paris') ?? cities[0] ?? null;
  return cities.reduce((a, b) => (distanceKm(p, b.center) < distanceKm(p, a.center) ? b : a));
}

/**
 * Pour les champs d'avant (`PlanCityZ`, cinq valeurs) : la ville elle-même si c'est une des cinq, sinon la ville de
 * lancement la plus proche de son centre.
 */
export function legacyPlanCity(city: Pick<OpenCity, 'id' | 'center'>): PlanCity {
  if (isPlanCity(city.id)) return city.id;
  return (nearestOpenCity(LAUNCH_CITIES, city.center)?.id ?? 'paris') as PlanCity;
}

/**
 * Centre et rayon d'une ville à ouvrir, tirés de ses lieux validés : centre = moyenne, rayon = distance du lieu le plus
 * éloigné (borné de 3 à 15 km). Null sans lieu.
 */
export function cityAreaOfPlaces(points: readonly GeoPoint[]): { center: GeoPoint; radiusKm: number } | null {
  if (points.length === 0) return null;
  const center = { lat: points.reduce((s, p) => s + p.lat, 0) / points.length, lng: points.reduce((s, p) => s + p.lng, 0) / points.length };
  const far = Math.max(...points.map((p) => distanceKm(p, center)));
  const r = (n: number) => Math.round(n * 10) / 10;
  return { center: { lat: Math.round(center.lat * 1e5) / 1e5, lng: Math.round(center.lng * 1e5) / 1e5 }, radiusKm: r(Math.min(15, Math.max(3, far))) };
}
