/**
 * Lieux (ADR 0001 §7) : seul un lieu relu à la main (`listed`) est proposé. Deux entrées, toujours `draft` :
 * - l'import OpenStreetMap (types d'objets listés ici, jamais validés automatiquement) ;
 * - « Proposer un lieu » depuis l'app, avec un contrôle anti-domicile : ni texte qui parle d'un domicile, ni point à
 *   moins de 250 m de la zone de domicile de la personne, ni hors de sa ville ; trois propositions par jour au plus.
 * Pur.
 */
import { type GeoPoint, distanceKm } from '../vision';
import type { Locale } from '../vision';
import type { PlaceKind } from './model';
import { placeTextProblem } from './title';

/**
 * Distance minimale (mètres) entre un lieu proposé et la zone de domicile de la personne. Le domicile n'est gardé
 * qu'arrondi à une maille de 300 m : le vrai point peut en être à ~212 m ; 250 m couvre ce cas.
 */
export const PLACE_HOME_MIN_METERS = 250;
/** Propositions de lieux par personne et par jour. */
export const PLACE_PROPOSALS_PER_DAY = 3;
/** Rayon (km) autour du centre de la ville dans lequel un lieu proposé doit tomber. */
export const PLACE_CITY_RADIUS_KM = 25;

export const PLACE_NAME_MAX = 80;
export const PLACE_STREET_MAX = 120;
export const PLACE_NOTE_MAX = 200;

export type PlaceProposalProblem = 'home' | 'content' | 'far';

/** Contrôle d'un lieu proposé ; `null` : il part dans la file de relecture (`draft`). */
export function placeProposalProblem(i: {
  name: string;
  street: string | null;
  note: string | null;
  point: GeoPoint;
  /** Domicile approché de la personne (zone), s'il est connu. */
  home: GeoPoint | null;
  cityCenter: GeoPoint;
  locale?: Locale;
}): PlaceProposalProblem | null {
  for (const text of [i.name, i.street ?? '', i.note ?? '']) {
    const problem = placeTextProblem(text, i.locale ?? 'fr');
    if (problem) return problem;
  }
  if (i.home && distanceKm(i.point, i.home) * 1000 < PLACE_HOME_MIN_METERS) return 'home';
  if (distanceKm(i.point, i.cityCenter) > PLACE_CITY_RADIUS_KM) return 'far';
  return null;
}

/**
 * Type de lieu d'un objet OpenStreetMap (étiquettes), ou null s'il n'entre pas dans la liste de l'ADR. Seuls des lieux
 * publics : bars, bistrots, cafés, restaurants, cafés-jeux, cinémas, musées, marchés, parcs, places.
 */
export function osmPlaceKind(tags: Readonly<Record<string, string | undefined>>): PlaceKind | null {
  const amenity = tags.amenity;
  const name = (tags.name ?? '').toLowerCase();
  if (!tags.name) return null;
  if (tags.access === 'private' || tags.access === 'no') return null;
  if (amenity === 'bar' || amenity === 'pub' || amenity === 'biergarten') return 'bar';
  if (amenity === 'cafe') return tags.cafe === 'board_game' || /jeux|ludo|board game/.test(name) ? 'cafe_jeux' : 'cafe';
  if (amenity === 'restaurant') return /bistro|brasserie|bouchon|estaminet/.test(name) ? 'bistrot' : 'restaurant';
  if (amenity === 'cinema') return 'cinema';
  if (amenity === 'marketplace') return 'marche';
  if (tags.tourism === 'museum') return 'musee';
  if (tags.leisure === 'park' || tags.leisure === 'garden') return tags.access === 'customers' ? null : 'parc';
  if (tags.place === 'square' || (tags.highway === 'pedestrian' && /^place\b/.test(name))) return 'place';
  return null;
}
