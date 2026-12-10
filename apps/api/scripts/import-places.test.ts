/** Import OpenStreetMap : objets Overpass → lieux `draft` de la ville, SQL rejouable (fixture écrite à la main). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEPARTEMENTS, cityBbox, overpassDepartementQuery, overpassQuery, placesFromOverpass, placesSql, stableId, timezoneOf } from '../src/modules/plans/infrastructure/osm-import';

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

  it('France entière : un département, ses communes (slug), sa zone par code postal ; sans commune ni zone : écarté', () => {
    const el = (id: number, lat: number, lon: number, tags: Record<string, string>) => ({ type: 'node' as const, id, lat, lon, tags: { amenity: 'cafe', ...tags } });
    const places = placesFromOverpass(
      [
        el(1, 45.1885, 5.7245, { name: 'Café de la Table Ronde', 'addr:postcode': '38000', 'addr:city': 'Grenoble' }),
        el(2, 45.4397, 4.3872, { name: 'Le Saint-Ét', 'addr:postcode': '42000', 'addr:city': 'Saint-Étienne' }),
        el(3, 45.19, 5.73, { name: 'Sans adresse' }),
        el(4, 45.2, 5.7, { name: 'Sans commune', 'addr:postcode': '38100' }),
        el(5, 45.1885, 5.7245, { name: 'Bar sans type', amenity: 'bank', 'addr:postcode': '38000', 'addr:city': 'Grenoble' }),
      ],
      { departement: '38' },
    );
    expect(places).toHaveLength(1);
    expect(places[0]).toMatchObject({ city: 'grenoble', departement: '38', zoneId: 'cp-38000', kind: 'cafe' });
    const loire = placesFromOverpass([el(2, 45.4397, 4.3872, { name: 'Le Saint-Ét', 'addr:postcode': '42000', 'addr:city': 'Saint-Étienne' })], { departement: '42' });
    expect(loire[0]).toMatchObject({ city: 'saint-etienne', departement: '42' });
    const sql = placesSql(places, 'département 38');
    expect(sql).toContain("'grenoble', '38'");
    expect(sql).toContain("'draft')");
    expect(overpassDepartementQuery('2A')).toContain('"ref:INSEE"="2A"');
    expect(() => overpassDepartementQuery('20')).toThrow();
    expect(DEPARTEMENTS).toHaveLength(101);
    expect(timezoneOf('974')).toBe('Indian/Reunion');
    expect(timezoneOf('75')).toBe('Europe/Paris');
  });
});
