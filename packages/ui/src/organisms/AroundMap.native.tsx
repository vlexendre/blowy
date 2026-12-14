/**
 * Carte réelle d'« Autour de toi » (Plans d'Apple sur iPhone, sans clé) : le cercle de ta zone, toi au centre, les
 * minimoas compatibles en médaillons à leur position arrondie et décalée par le serveur (jamais exacte, jamais en
 * direct), les silhouettes floues au-delà. Sombre comme l'app ; on la déplace et on zoome comme Plans, sans la tourner
 * ni l'incliner ; « recentrer » revient au cercle.
 */
import { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, PROVIDER_DEFAULT } from 'react-native-maps';

import type { AroundMapProps } from './AroundMap.types';

export type { AroundMapProps, GeoPoint } from './AroundMap.types';

export const HAS_REAL_MAP = true;

export function AroundMap({ center, radiusKm, me, people, far, padding, ring, ringFill, silhouette }: AroundMapProps) {
  const map = useRef<MapView>(null);
  // Le cercle entier à l'écran, avec un peu d'air (1 degré de latitude ≈ 111 km).
  const region = useMemo(() => {
    const span = (radiusKm * 2 * 1.35) / 111;
    return {
      latitude: center.latitude,
      longitude: center.longitude,
      latitudeDelta: span,
      longitudeDelta: span / Math.max(0.2, Math.cos((center.latitude * Math.PI) / 180)),
    };
  }, [center.latitude, center.longitude, radiusKm]);
  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={map}
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        region={region}
        userInterfaceStyle="dark"
        mapPadding={{ top: padding.top, bottom: padding.bottom, left: 0, right: 0 }}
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
        <Circle center={center} radius={radiusKm * 1000} strokeColor={ring} fillColor={ringFill} strokeWidth={2} lineDashPattern={[4, 8]} />
        {far.map((f, i) => (
          <Marker key={`far${i}`} coordinate={f} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: silhouette, opacity: 0.55 }} />
          </Marker>
        ))}
        {people.map((p) => (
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
