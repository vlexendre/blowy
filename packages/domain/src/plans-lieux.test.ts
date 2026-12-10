/** Lot 3 : lieux d'OpenStreetMap, « Proposer un lieu » (anti-domicile), chiffres des plans. */
import { describe, expect, it } from 'vitest';
import { mondayOfDay, osmPlaceKind, placeProposalProblem, planStats } from './plans';

describe('osmPlaceKind', () => {
  it('les types listés par l’ADR, rien d’autre ; jamais un lieu privé ou sans nom', () => {
    expect(osmPlaceKind({ amenity: 'pub', name: 'Le Progrès' })).toBe('bar');
    expect(osmPlaceKind({ amenity: 'cafe', name: 'Le Dé à Coudre', cafe: 'board_game' })).toBe('cafe_jeux');
    expect(osmPlaceKind({ amenity: 'restaurant', name: 'Bistrot Paul Bert' })).toBe('bistrot');
    expect(osmPlaceKind({ amenity: 'restaurant', name: 'Chez Omar' })).toBe('restaurant');
    expect(osmPlaceKind({ tourism: 'museum', name: 'Carnavalet' })).toBe('musee');
    expect(osmPlaceKind({ amenity: 'marketplace', name: 'Marché des Enfants-Rouges' })).toBe('marche');
    expect(osmPlaceKind({ leisure: 'park', name: 'Square du Temple' })).toBe('parc');
    expect(osmPlaceKind({ place: 'square', name: 'Place de la République' })).toBe('place');
    expect(osmPlaceKind({ amenity: 'bar' })).toBeNull();
    expect(osmPlaceKind({ amenity: 'bar', name: 'Club privé', access: 'private' })).toBeNull();
    expect(osmPlaceKind({ shop: 'bakery', name: 'Boulangerie' })).toBeNull();
    expect(osmPlaceKind({ building: 'house', name: 'Maison' })).toBeNull();
  });
});

describe('placeProposalProblem', () => {
  const center = { lat: 48.8566, lng: 2.3522 };
  const base = { street: null, note: null, home: { lat: 48.8686, lng: 2.3619 }, cityCenter: center };
  it('domicile (texte ou moins de 250 m de la zone de domicile), texte privé, hors de la ville', () => {
    expect(placeProposalProblem({ ...base, name: 'Square du Temple', point: { lat: 48.8645, lng: 2.3605 } })).toBeNull();
    expect(placeProposalProblem({ ...base, name: 'Le comptoir', point: { lat: 48.8675, lng: 2.3637 } })).toBe('home');
    expect(placeProposalProblem({ ...base, name: 'Chez moi', point: { lat: 48.8645, lng: 2.3605 } })).toBe('home');
    expect(placeProposalProblem({ ...base, name: 'Bar', note: 'mon insta : @lou', point: { lat: 48.8645, lng: 2.3605 } })).toBe('content');
    expect(placeProposalProblem({ ...base, name: 'Parc', point: { lat: 45.777, lng: 4.855 } })).toBe('far');
  });
});

describe('planStats', () => {
  it('par semaine et par ville ; taux sur les plans finis seulement', () => {
    expect(mondayOfDay('2027-01-17')).toBe('2027-01-11');
    const p = (localDay: string, status: 'open' | 'ended' | 'expired' | 'cancelled' | 'removed', confirmed: boolean, endReason: 'over' | 'not_enough' | 'host_cancelled' | 'moderation' | null = null) => ({
      localDay, city: 'paris', status, endReason, confirmedAt: confirmed ? '2027-01-12T10:00:00Z' : null, tookPlace: status === 'ended' ? true : null,
    });
    const { rows, totals } = planStats([p('2027-01-12', 'ended', true, 'over'), p('2027-01-13', 'expired', false, 'not_enough'), p('2027-01-14', 'open', false), p('2027-01-14', 'cancelled', false, 'host_cancelled'), p('2027-01-15', 'removed', false, 'moderation')]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ week: '2027-01-11', posed: 5, confirmed: 1, tookPlace: 1, notEnough: 1, cancelled: 1, removed: 1 });
    expect(rows[0]?.confirmationRate).toBeCloseTo(1 / 3);
    expect(totals.posed).toBe(5);
  });
});
