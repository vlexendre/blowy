/**
 * Plan stylisé d'un quartier (décor : îlots, avenues, eau ; aucun nom, ce n'est pas un plan) et projection des
 * coordonnées autour d'un centre. Sert à la carte dessinée du Quartier (`PlanMap`) et à ses repli.
 */
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { extra, themed } from '../theme';

export interface MapPoint {
  latitude: number;
  longitude: number;
}

const KM_PER_DEG = 111.32;
/** Écart minimal entre deux autocollants (visage + puce du prénom, plus haut que large). */
const STICKER = 84;

/** Projection équirectangulaire autour du centre : km → points. */
export function projectAround(center: MapPoint, p: MapPoint, pxPerKm: number): { dx: number; dy: number } {
  const kx = KM_PER_DEG * Math.cos((center.latitude * Math.PI) / 180);
  return { dx: (p.longitude - center.longitude) * kx * pxPerKm, dy: -(p.latitude - center.latitude) * KM_PER_DEG * pxPerKm };
}

/** Décor : îlots et rues (aucun nom : ce n'est pas un plan). */
export function MapStreets({ w, h }: { w: number; h: number }) {
  const blocks: ReactNode[] = [];
  for (let y = -10; y < h; y += 46) {
    for (let x = -14; x < w; x += 58) {
      const k = ((x * 7 + y * 13) >>> 0) % 5;
      blocks.push(<View key={`${x}:${y}`} style={[styles.block, { left: x + 4, top: y + 4, width: 50, height: 38 }, k === 0 ? styles.park : null]} />);
    }
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.ground]}>
      {blocks}
      <View style={[styles.avenue, { top: h * 0.3, width: w * 1.6, left: -w * 0.3, transform: [{ rotate: '-14deg' }] }]} />
      <View style={[styles.avenue, { top: h * 0.62, width: w * 1.6, left: -w * 0.3, transform: [{ rotate: '8deg' }] }]} />
      <View style={[styles.avenue, styles.vertical, { left: w * 0.32, height: h * 1.2, top: -h * 0.1, transform: [{ rotate: '18deg' }] }]} />
      <View style={[styles.water, { top: h * 0.8, width: w * 1.6, left: -w * 0.3, transform: [{ rotate: '-6deg' }] }]} />
    </View>
  );
}

const styles = themed(() => ({
  ground: { backgroundColor: extra.map.ground },
  block: { position: 'absolute', borderRadius: 5, backgroundColor: extra.map.block },
  park: { backgroundColor: extra.map.park },
  avenue: { position: 'absolute', height: 14, backgroundColor: extra.map.avenue },
  vertical: { width: 12 },
  water: { position: 'absolute', height: 40, borderRadius: 20, backgroundColor: extra.map.water },
}));
