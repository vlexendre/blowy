/**
 * Carte réelle des rencontres : Mapbox, style « nuit Minimoa », quand l'app a une clé (`AroundMapMapbox`) ; sinon,
 * ou si Mapbox ne s'ouvre pas, Plans d'Apple en sombre (sans clé) : le cercle de ta zone, toi au centre, les
 * minimoas compatibles de ta zone en médaillons, à leur position arrondie et décalée par le serveur (jamais exacte,
 * jamais en direct) ; personne au-delà du cercle. Sombre comme l'app. Avec Minimoa+ on la déplace et on zoome, sans la
 * tourner ni l'incliner ; sans, elle reste figée sur ta zone.
 */
import { Component, type ReactNode, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, PROVIDER_DEFAULT } from 'react-native-maps';

import type { AroundMapProps } from './AroundMap.types';

export type { AroundMapProps, GeoPoint } from './AroundMap.types';

export const HAS_REAL_MAP = true;

/** Distance en km entre deux points (assez précis à l'échelle d'une ville). */
function km(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const dy = (a.latitude - b.latitude) * 111;
  const dx = (a.longitude - b.longitude) * 111 * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(dx, dy);
}

/** Module Mapbox chargé à la demande : une app sans le module natif (ancienne build) ne le touche jamais. */
type MapboxModule = typeof import('./AroundMapMapbox.native');
let mapbox: MapboxModule | null | undefined;
function loadMapbox(): MapboxModule | null {
  if (mapbox === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      mapbox = require('./AroundMapMapbox.native') as MapboxModule;
    } catch {
      mapbox = null;
    }
  }
  return mapbox;
}

/** Si Mapbox échoue en se dessinant, la carte d'Apple prend la place : jamais d'écran vide ni de plantage. */
class MapboxGuard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function AroundMap(props: AroundMapProps) {
  const apple = <AppleAroundMap {...props} />;
  const mod = props.mapboxToken ? loadMapbox() : null;
  if (!mod) return apple;
  return (
    <View style={StyleSheet.absoluteFill}>
      <MapboxGuard fallback={apple}>
        <mod.MapboxAroundMap {...props} inZone={(p) => km(props.center, p) <= props.radiusKm} />
      </MapboxGuard>
    </View>
  );
}

function AppleAroundMap({ center, radiusKm, me, people, interactive, padding, ring, ringFill, frameKm }: AroundMapProps) {
  const map = useRef<MapView>(null);
  // Le cercle entier à l'écran, avec un peu d'air (1 degré de latitude ≈ 111 km).
  const region = useMemo(() => {
    const span = (frameKm ? frameKm * 2 : radiusKm * 2 * 1.35) / 111;
    return {
      latitude: center.latitude,
      longitude: center.longitude,
      latitudeDelta: span,
      longitudeDelta: span / Math.max(0.2, Math.cos((center.latitude * Math.PI) / 180)),
    };
  }, [center.latitude, center.longitude, radiusKm, frameKm]);
  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        region={region}
        userInterfaceStyle="dark"
        mapPadding={{ top: padding.top, bottom: padding.bottom, left: padding.left ?? 0, right: padding.right ?? 0 }}
        // Sans Minimoa+ : la carte ne bouge pas (ta zone seulement) ; avec : on la déplace et on zoome comme Plans.
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        zoomTapEnabled={interactive}
        pitchEnabled={false}
        rotateEnabled={false}
        showsPointsOfInterests={false}
        showsBuildings={false}
        showsCompass={false}
        showsScale={false}
        showsUserLocation={false}
        toolbarEnabled={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Circle center={center} radius={radiusKm * 1000} strokeColor={ring} fillColor={ringFill} strokeWidth={0} />
        {/* Seulement les gens de ta zone : personne n'est montré au-delà du cercle. */}
        {people.filter((p) => km(center, p.at) <= radiusKm).map((p) => (
          <Marker key={p.key} coordinate={p.at} anchor={{ x: 0.5, y: 0.5 }}>
            {p.node}
          </Marker>
        ))}
        <Marker coordinate={center} anchor={{ x: 0.5, y: 0.5 }} zIndex={10}>
          {me}
        </Marker>
      </MapView>
    </View>
  );
}
