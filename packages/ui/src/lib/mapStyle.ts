/**
 * Style Mapbox « nuit Minimoa » de la carte des rencontres, sur le modèle de TripBFF (rues pâles, parcs et eau qui se
 * détachent, noms de quartiers) mais de nuit, comme l'app : fond prune, rues en verre sombre, parcs et eau qui
 * brillent. Tuiles vectorielles Mapbox Streets v8 ; aucune enseigne ni point d'intérêt (rien qui pointe une adresse).
 * Couleurs : `kit.carteNuit` (@blowy/tokens).
 */
import { kit } from '@blowy/tokens';

const c = kit.carteNuit;
const FONT = ['DIN Pro Medium', 'Arial Unicode MS Regular'];
const FONT_BOLD = ['DIN Pro Bold', 'Arial Unicode MS Bold'];

/** Largeur d'une rue selon le zoom (interpolation exponentielle, comme les styles Mapbox). */
const width = (z12: number, z18: number) => ['interpolate', ['exponential', 1.5], ['zoom'], 12, z12, 18, z18];

const MAJOR = ['motorway', 'trunk', 'primary', 'secondary'];
const MINOR = ['tertiary', 'street', 'street_limited', 'service'];

export function minimoaNightStyle(): Record<string, unknown> {
  return {
    version: 8,
    name: 'minimoa-nuit',
    glyphs: 'mapbox://fonts/mapbox/{fontstack}/{range}.pbf',
    sources: { streets: { type: 'vector', url: 'mapbox://mapbox.mapbox-streets-v8' } },
    layers: [
      { id: 'fond', type: 'background', paint: { 'background-color': c.fond } },
      { id: 'terre', type: 'fill', source: 'streets', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['residential', 'commercial', 'industrial', 'school', 'hospital'], true, false], paint: { 'fill-color': c.terre } },
      // Parcs : un aplat vert nuit et un liseré plus clair, comme une lueur.
      { id: 'parcs', type: 'fill', source: 'streets', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['park', 'grass', 'pitch', 'cemetery', 'wood', 'scrub', 'agriculture'], true, false], paint: { 'fill-color': c.parc, 'fill-outline-color': c.parcLueur } },
      { id: 'parcs-lueur', type: 'line', source: 'streets', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['park', 'wood'], true, false], paint: { 'line-color': c.parcLueur, 'line-opacity': 0.35, 'line-width': 2, 'line-blur': 2 } },
      // Eau : bleu nuit, bord lumineux.
      { id: 'eau', type: 'fill', source: 'streets', 'source-layer': 'water', paint: { 'fill-color': c.eau } },
      { id: 'eau-lueur', type: 'line', source: 'streets', 'source-layer': 'water', paint: { 'line-color': c.eauLueur, 'line-opacity': 0.45, 'line-width': 2.5, 'line-blur': 3 } },
      { id: 'rivieres', type: 'line', source: 'streets', 'source-layer': 'waterway', paint: { 'line-color': c.eau, 'line-width': width(1.5, 6) } },
      { id: 'batiments', type: 'fill', source: 'streets', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': c.batiment, 'fill-opacity': 0.8 } },
      { id: 'rail', type: 'line', source: 'streets', 'source-layer': 'road', filter: ['==', ['get', 'class'], 'major_rail'], paint: { 'line-color': c.rail, 'line-width': 1, 'line-dasharray': [3, 3] } },
      { id: 'rues-bord', type: 'line', source: 'streets', 'source-layer': 'road', filter: ['match', ['get', 'class'], MINOR, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.rueBord, 'line-width': width(1.6, 14) } },
      { id: 'rues', type: 'line', source: 'streets', 'source-layer': 'road', filter: ['match', ['get', 'class'], MINOR, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.rue, 'line-width': width(1, 11) } },
      { id: 'grandes-rues-lueur', type: 'line', source: 'streets', 'source-layer': 'road', filter: ['match', ['get', 'class'], MAJOR, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.grandeRueLueur, 'line-opacity': 0.3, 'line-width': width(5, 26), 'line-blur': 4 } },
      { id: 'grandes-rues', type: 'line', source: 'streets', 'source-layer': 'road', filter: ['match', ['get', 'class'], MAJOR, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c.grandeRue, 'line-width': width(2, 16) } },
      // Noms : quartiers en capitales espacées (comme TripBFF), villes en gras ; jamais de rue ni de lieu précis.
      { id: 'quartiers', type: 'symbol', source: 'streets', 'source-layer': 'place_label', filter: ['match', ['get', 'class'], ['settlement_subdivision'], true, false], layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': FONT, 'text-size': 11, 'text-letter-spacing': 0.18, 'text-max-width': 8 }, paint: { 'text-color': c.nomQuartier, 'text-halo-color': c.nomHalo, 'text-halo-width': 1.2 } },
      { id: 'villes', type: 'symbol', source: 'streets', 'source-layer': 'place_label', filter: ['match', ['get', 'class'], ['settlement'], true, false], layout: { 'text-field': ['get', 'name'], 'text-font': FONT_BOLD, 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 13, 14, 18], 'text-max-width': 8 }, paint: { 'text-color': c.nom, 'text-halo-color': c.nomHalo, 'text-halo-width': 1.5 } },
    ],
  };
}

/** Cercle de rayon `radiusKm` autour d'un point, en polygone GeoJSON (64 côtés). */
export function circlePolygon(center: { latitude: number; longitude: number }, radiusKm: number, steps = 64): { type: 'Feature'; properties: Record<string, never>; geometry: { type: 'Polygon'; coordinates: number[][][] } } {
  const ring: number[][] = [];
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.max(0.2, Math.cos((center.latitude * Math.PI) / 180)));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    ring.push([center.longitude + dLng * Math.cos(a), center.latitude + dLat * Math.sin(a)]);
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } };
}
