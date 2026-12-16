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
  /** Minimoa+ : on déplace et on zoome la carte ; sans Minimoa+, elle reste figée sur ta zone. */
  interactive: boolean;
  /** Marges de la carte sous le titre et le bandeau (pt) : le cercle reste visible entre les deux. */
  padding: { top: number; bottom: number; left?: number; right?: number };
  /** Couleurs du cercle (contour, remplissage). */
  ring: string;
  ringFill: string;
  /**
   * Clé publique Mapbox (`EXPO_PUBLIC_MAPBOX_TOKEN`, lue par l'app) : la carte « nuit Minimoa » dessinée par Mapbox.
   * Absente, ou si Mapbox ne s'ouvre pas : Plans d'Apple, en sombre.
   */
  mapboxToken?: string | null;
  /** Demi-côté du cadre à montrer autour du centre, en km (défaut : tout le cercle, avec un peu d'air). */
  frameKm?: number;
}
