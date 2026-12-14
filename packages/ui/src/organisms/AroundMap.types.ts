import type { ReactNode } from 'react';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface AroundMapProps {
  /** Centre de la zone (arrondi par le serveur) et son rayon. */
  center: GeoPoint;
  radiusKm: number;
  /** Ton minimoa, au centre. */
  me: ReactNode;
  /** Les minimoas compatibles, à leur position arrondie et décalée (jamais exacte, jamais en direct). */
  people: readonly { key: string; at: GeoPoint; node: ReactNode }[];
  /** Silhouettes floues au-delà du cercle. */
  far: readonly GeoPoint[];
  /** Marges de la carte sous le titre et le bandeau (pt) : le cercle reste visible entre les deux. */
  padding: { top: number; bottom: number };
  /** Couleurs du cercle (contour, remplissage) et des silhouettes. */
  ring: string;
  ringFill: string;
  silhouette: string;
}
