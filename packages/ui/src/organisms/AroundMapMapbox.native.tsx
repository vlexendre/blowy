/**
 * Carte des rencontres dessinée par Mapbox, style « nuit Minimoa » (`lib/mapStyle.ts`) : le cercle de ta zone, toi au
 * centre, les minimoas de ta zone en médaillons à leur position arrondie et décalée par le serveur (jamais exacte,
 * jamais en direct). Avec Minimoa+ on la déplace et on zoome, sans la tourner ni l'incliner ; sans, elle reste figée.
 * Chargé à la demande par `AroundMap` (seulement avec une clé), qui repasse sur Plans d'Apple si Mapbox échoue.
 */
import Mapbox from '@rnmapbox/maps';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { circlePolygon, minimoaNightStyle } from '../lib/mapStyle';
import type { AroundMapProps } from './AroundMap.types';

const STYLE = JSON.stringify(minimoaNightStyle());
let tokenSet: string | null = null;

export function MapboxAroundMap({ center, radiusKm, me, people, interactive, padding, ring, ringFill, mapboxToken, frameKm, inZone }: AroundMapProps & { inZone: (p: { latitude: number; longitude: number }) => boolean }) {
  if (mapboxToken && tokenSet !== mapboxToken) {
    void Mapbox.setAccessToken(mapboxToken);
    tokenSet = mapboxToken;
  }
  const zone = useMemo(() => circlePolygon(center, radiusKm), [center, radiusKm]);
  // Le cercle entier à l'écran, avec un peu d'air (1 degré de latitude ≈ 111 km).
  const bounds = useMemo(() => {
    const half = frameKm ?? radiusKm * 1.15;
    const dLat = half / 111;
    const dLng = half / (111 * Math.max(0.2, Math.cos((center.latitude * Math.PI) / 180)));
    return {
      ne: [center.longitude + dLng, center.latitude + dLat],
      sw: [center.longitude - dLng, center.latitude - dLat],
      paddingTop: padding.top,
      paddingBottom: padding.bottom,
      paddingLeft: 12,
      paddingRight: 12,
    };
  }, [center.latitude, center.longitude, radiusKm, frameKm, padding.top, padding.bottom]);
  return (
    <Mapbox.MapView
      style={StyleSheet.absoluteFill}
      styleJSON={STYLE}
      scrollEnabled={interactive}
      zoomEnabled={interactive}
      pitchEnabled={false}
      rotateEnabled={false}
      compassEnabled={false}
      scaleBarEnabled={false}
      // Logo et attribution : obligatoires (conditions de Mapbox), en bas à gauche, sous le tiroir.
      logoEnabled
      attributionEnabled
      logoPosition={{ bottom: padding.bottom - 28, left: 12 }}
      attributionPosition={{ bottom: padding.bottom - 28, right: 12 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Mapbox.Camera bounds={bounds} animationDuration={0} />
      <Mapbox.ShapeSource id="zone" shape={zone}>
        <Mapbox.FillLayer id="zone-fond" style={{ fillColor: ringFill }} />
        <Mapbox.LineLayer id="zone-bord" style={{ lineColor: ring, lineWidth: 2, lineDasharray: [1, 3] }} />
      </Mapbox.ShapeSource>
      {/* Seulement les gens de ta zone : personne n'est montré au-delà du cercle. */}
      {people
        .filter((p) => inZone(p.at))
        .map((p) => (
          <Mapbox.MarkerView key={p.key} coordinate={[p.at.longitude, p.at.latitude]} anchor={{ x: 0.5, y: 0.5 }} allowOverlap allowOverlapWithPuck>
            <View>{p.node}</View>
          </Mapbox.MarkerView>
        ))}
      <Mapbox.MarkerView coordinate={[center.longitude, center.latitude]} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
        <View>{me}</View>
      </Mapbox.MarkerView>
    </Mapbox.MapView>
  );
}
