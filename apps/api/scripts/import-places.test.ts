/** Import OpenStreetMap : objets Overpass → lieux `draft` de la ville, SQL rejouable (fixture écrite à la main). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cityBbox, overpassQuery, placesFromOverpass, placesSql, stableId } from '../src/modules/plans/infrastructure/osm-import';

const fixture = JSON.parse(readFileSync(new URL('../test/fixtures/overpass-paris.json', import.meta.url), 'utf8')) as { elements: Parameters<typeof placesFromOverpass>[0] };

describe('import OpenStreetMap', () => {
  it('garde les lieux publics nommés de la ville, jamais privés ni d’une autre ville, sans doublon', () => {
    const places = placesFromOverpass(fixture.elements, 'paris');
    expect(places.map((p) => [p.name, p.kind]).sort()).toEqual([
      ['L’Ami Louis', 'restaurant'],
      ['Le Dé à Coudre', 'cafe_jeux'],
      ['Le Progrès', 'bar'],
      ['Square du Temple', 'parc'],
    ].map(([n, k]) => [n!.replace('’', "'"), k]).sort());
    expect(places.every((p) => p.city === 'paris' && p.zoneId.startsWith('paris'))).toBe(true);
    expect(places.find((p) => p.name === 'Le Progrès')).toMatchObject({ sourceRef: 'node/101', street: 'Rue de Bretagne' });
    expect(stableId('node/101')).toBe(places.find((p) => p.sourceRef === 'node/101')!.id);
    expect(stableId('node/101')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('revue globale M4 : entrée mal formée écartée (type, identifiant, coordonnées non finies ou hors bornes)', () => {
    const good = { type: 'node', id: 9001, lat: 48.8632, lon: 2.3622, tags: { amenity: 'bar', name: 'Le Bon Coin' } };
    const bad = [
      { ...good, type: 'area' },
      { ...good, id: 1.5 },
      { ...good, id: -3 },
      { ...good, id: '9002' },
      { ...good, id: 9003, lat: Number.NaN },
      { ...good, id: 9004, lon: Number.POSITIVE_INFINITY },
      { ...good, id: 9005, lat: '48.86' },
      { ...good, id: 9006, lat: 148.86 },
      { ...good, id: 9007, tags: 'bar' },
    ] as unknown as Parameters<typeof placesFromOverpass>[0];
    const places = placesFromOverpass([...bad, good] as Parameters<typeof placesFromOverpass>[0], 'paris');
    expect(places.map((p) => p.sourceRef)).toEqual(['node/9001']);
  });

  it('SQL : statut draft, source osm, rejouable, apostrophes échappées ; la requête vise la ville', () => {
    const sql = placesSql(placesFromOverpass(fixture.elements, 'paris'), 'paris');
    expect(sql).toContain("'draft')");
    expect(sql).not.toContain("'listed'");
    expect(sql).toContain('on conflict (source, source_ref) where source_ref is not null do nothing;');
    expect(sql).toContain("'L''Ami Louis'");
    expect(sql).toContain('contributeurs d’OpenStreetMap');
    const [s, w, n, e] = cityBbox('paris');
    expect(s).toBeLessThan(48.8566);
    expect(n).toBeGreaterThan(48.8566);
    expect(w).toBeLessThan(e);
    expect(overpassQuery('paris')).toContain('"tourism"="museum"');
  });
});
