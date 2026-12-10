import { describe, expect, it } from 'vitest';
import { LAUNCH_CITIES, type OpenCity, cityAreaOfPlaces, citySlug, departementOfPostcode, legacyPlanCity, nearestOpenCity, openCityOfPoint } from './index';

const GRENOBLE: OpenCity = { id: 'grenoble', name: 'Grenoble', departement: '38', center: { lat: 45.1885, lng: 5.7245 }, radiusKm: 6 };

describe('villes ouvertes (liste passée en paramètre)', () => {
  it('la ville ouverte d’un point : dans son cercle seulement ; ville fermée = absente de la liste', () => {
    expect(openCityOfPoint(LAUNCH_CITIES, { lat: 48.8632, lng: 2.3622 })?.id).toBe('paris');
    expect(openCityOfPoint(LAUNCH_CITIES, { lat: 45.19, lng: 5.73 })).toBeNull();
    expect(openCityOfPoint([...LAUNCH_CITIES, GRENOBLE], { lat: 45.19, lng: 5.73 })?.id).toBe('grenoble');
    expect(openCityOfPoint(LAUNCH_CITIES, null)).toBeNull();
  });
  it('la plus proche (hors de toutes) ; sans point : Paris si ouverte ; liste vide : rien', () => {
    expect(nearestOpenCity(LAUNCH_CITIES, { lat: 45.19, lng: 5.73 })?.id).toBe('lyon');
    expect(nearestOpenCity(LAUNCH_CITIES, null)?.id).toBe('paris');
    expect(nearestOpenCity([GRENOBLE], null)?.id).toBe('grenoble');
    expect(nearestOpenCity([], { lat: 0, lng: 0 })).toBeNull();
  });
  it('champs d’avant : une des cinq villes, sinon la plus proche des cinq', () => {
    expect(legacyPlanCity({ id: 'lille', center: { lat: 50.63, lng: 3.06 } })).toBe('lille');
    expect(legacyPlanCity(GRENOBLE)).toBe('lyon');
  });
  it('slug d’une commune, département d’un code postal', () => {
    expect(citySlug('Saint-Étienne')).toBe('saint-etienne');
    expect(citySlug("L'Haÿ-les-Roses")).toBe('l-hay-les-roses');
    expect(citySlug('  Œuilly  ')).toBe('oeuilly');
    expect(departementOfPostcode('75011')).toBe('75');
    expect(departementOfPostcode('20000')).toBe('2A');
    expect(departementOfPostcode('20200')).toBe('2B');
    expect(departementOfPostcode('97400')).toBe('974');
    expect(departementOfPostcode('7501')).toBeNull();
  });
  it('centre et rayon d’une ville à ouvrir, tirés de ses lieux (borné de 3 à 15 km)', () => {
    expect(cityAreaOfPlaces([])).toBeNull();
    const a = cityAreaOfPlaces([{ lat: 45.18, lng: 5.72 }, { lat: 45.2, lng: 5.73 }])!;
    expect(a.center.lat).toBeCloseTo(45.19, 3);
    expect(a.radiusKm).toBe(3);
    expect(cityAreaOfPlaces([{ lat: 45, lng: 5 }, { lat: 46, lng: 5 }])!.radiusKm).toBe(15);
  });
});
