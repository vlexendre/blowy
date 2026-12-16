import { describe, expect, it } from 'vitest';
import { MAP_SHARP_PER_DAY, mapSpotlight } from './map-spotlight';

const people = Array.from({ length: 30 }, (_, i) => `p${i}`);

describe('mapSpotlight', () => {
  it('cinq au plus, jamais soi-même, sans doublon', () => {
    const picked = mapSpotlight('p3', '2026-12-16', [...people, 'p4']);
    expect(picked).toHaveLength(MAP_SHARP_PER_DAY);
    expect(picked).not.toContain('p3');
    expect(new Set(picked).size).toBe(picked.length);
  });
  it('stable dans la journée, quel que soit l’ordre des candidates', () => {
    expect(mapSpotlight('me', '2026-12-16', people)).toEqual(mapSpotlight('me', '2026-12-16', [...people].reverse()));
  });
  it('change d’un jour à l’autre et d’une personne à l’autre', () => {
    expect(mapSpotlight('me', '2026-12-16', people)).not.toEqual(mapSpotlight('me', '2026-12-17', people));
    expect(mapSpotlight('me', '2026-12-16', people)).not.toEqual(mapSpotlight('you', '2026-12-16', people));
  });
  it('moins de candidates que cinq : toutes', () => {
    expect(mapSpotlight('me', '2026-12-16', ['a', 'b']).sort()).toEqual(['a', 'b']);
    expect(mapSpotlight('me', '2026-12-16', [])).toEqual([]);
  });
});
