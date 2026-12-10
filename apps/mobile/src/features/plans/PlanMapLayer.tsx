/**
 * La carte du Quartier sur iPhone : Apple Plans (react-native-maps, sans clé ni coût de tuiles), atténuée, sans points
 * d'intérêt ; les plans en étiquettes (`PlanPin`) aux points décalés par le serveur, jamais sur le lieu. Ailleurs
 * (web, Android sans clé, module absent, erreur du module) : la carte dessinée (`PlanMap`).
 */
import { PlanMap, PlanPin, type PlanMapProps, useTheme } from '@blowy/ui';
import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

type MapsModule = typeof import('react-native-maps');
let maps: MapsModule | null = null;
if (Platform.OS === 'ios') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    maps = require('react-native-maps') as MapsModule;
  } catch {
    maps = null;
  }
}

const KM_PER_DEG = 111.32;

export function PlanMapLayer(props: PlanMapProps) {
  if (!maps || props.decorOnly) return <PlanMap {...props} />;
  return (
    <Fallback fallback={<PlanMap {...props} />}>
      <NativePlanMap {...props} module={maps} />
    </Fallback>
  );
}

function NativePlanMap({ module, center, radiusKm, pins, insetTop = 140, insetBottom = 220 }: PlanMapProps & { module: MapsModule }) {
  const { default: MapView, Marker } = module;
  const theme = useTheme();
  const ref = useRef<InstanceType<typeof MapView> | null>(null);
  const [ready, setReady] = useState(false);
  const initial = useMemo(() => {
    const spanKm = Math.max(1, radiusKm) * 2 * 1.8;
    return {
      latitude: center.latitude,
      longitude: center.longitude,
      latitudeDelta: spanKm / KM_PER_DEG,
      longitudeDelta: spanKm / (KM_PER_DEG * Math.cos((center.latitude * Math.PI) / 180)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Tous les plans visibles entre l'en-tête et le pied, toi compris.
  const points = useMemo(() => [center, ...pins.map((p) => p.position)], [center, pins]);
  useEffect(() => {
    if (!ready || !ref.current) return;
    ref.current.fitToCoordinates(points, { edgePadding: { top: insetTop + 40, bottom: insetBottom + 40, left: 100, right: 100 }, animated: true });
  }, [ready, points, insetTop, insetBottom]);

  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFill}
      initialRegion={initial}
      onMapReady={() => setReady(true)}
      mapType="mutedStandard"
      userInterfaceStyle={theme.scheme}
      showsPointsOfInterests={false}
      showsBuildings={false}
      showsCompass={false}
      showsScale={false}
      showsUserLocation={false}
      toolbarEnabled={false}
      pitchEnabled={false}
      rotateEnabled={false}
      mapPadding={{ top: insetTop, bottom: insetBottom, left: 0, right: 0 }}
    >
      {pins.map(({ key, position, ...pin }) => (
        <Marker key={key} coordinate={position} anchor={{ x: 0.5, y: 0.5 }} zIndex={pin.selected ? 10 : 5} onPress={pin.onPress}>
          <PlanPin {...pin} />
        </Marker>
      ))}
    </MapView>
  );
}

/** Une erreur du module natif ne casse pas l'écran : la carte dessinée prend le relais. */
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
