/**
 * Les cinq villes de lancement (docs/adr/0001-plans.md §7) : la ville d'une zone, et le cercle qui couvre chaque ville
 * (recherche des plans et des lieux par cellules). Pur.
 */
import type { Zone } from '../quartiers';
import type { GeoPoint } from '../vision';
import { type PlanCity, isPlanCity } from './model';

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
