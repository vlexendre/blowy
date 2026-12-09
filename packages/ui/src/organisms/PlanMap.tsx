/**
 * Carte dessinée du Quartier (V7-Quartier) : le plan stylisé du quartier, ta zone (cercle fin), « Toi » au centre et
 * les plans en étiquettes (`PlanPin`) aux points décalés par le serveur (`PlanCard.spot`, maille de 600 m : jamais le
 * lieu). Sert sur le web et de repli à la vraie carte. Aucune épingle sous l'en-tête ni sous le pied (`insetTop`,
 * `insetBottom`) : elles sont ramenées dans la partie visible.
 */
import { type ReactNode, useMemo, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { PlanPin, type PlanPinProps } from '../molecules/PlanPin';
import { alpha, color, extra, radius, shadow, themed } from '../theme';
import { type MapPoint, MapStreets, projectAround } from './MapStreets';
import { layoutPins, PIN_H, PIN_W } from './plan-layout';

export interface PlanMapPin extends PlanPinProps {
  key: string;
  position: MapPoint;
}

export interface PlanMapProps {
  center: MapPoint;
  radiusKm: number;
  pins: readonly PlanMapPin[];
  /** « Toi » au centre de ta zone (absent quand on regarde une autre ville). */
  meLabel?: string | null;
  /** Bulle du minimoa posée sous « Toi » (« Rien ce soir. Le quartier t'attend. »). */
  note?: string | null;
  insetTop?: number;
  insetBottom?: number;
  /** Décor seul (sans position, hors zone) : ni cercle, ni « Toi ». */
  decorOnly?: boolean;
  /** Des étiquettes ne tiennent pas : une puce « +n dans la liste » qui ouvre la liste. */
  moreLabel?: (hidden: number) => string;
  onMore?: () => void;
}


export function PlanMap({ center, radiusKm, pins, meLabel, note, insetTop = 140, insetBottom = 220, decorOnly = false, moreLabel, onMore }: PlanMapProps) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const usable = Math.max(200, box.h - insetTop - insetBottom);
  const cx = box.w / 2;
  const cy = insetTop + usable / 2;
  // Les plans de la ville tiennent dans la partie visible : l'échelle suit le plus lointain (au moins la zone).
  const far = useMemo(() => {
    let km = Math.max(0.3, radiusKm);
    for (const p of pins) {
      const { dx, dy } = projectAround(center, p.position, 1);
      km = Math.max(km, Math.abs(dx) * 1.1, Math.abs(dy) * 1.1);
    }
    return km;
  }, [pins, center, radiusKm]);
  const pxPerKm = Math.min(box.w / 2 - PIN_W / 2, usable / 2 - PIN_H / 2) / far;
  const zoneR = Math.max(40, Math.min(box.w * 0.3, radiusKm * pxPerKm));

  const placed = useMemo(() => {
    const raw = pins.map((p) => {
      const { dx, dy } = projectAround(center, p.position, pxPerKm);
      return { x: cx + dx, y: cy + dy };
    });
    return layoutPins(raw, { minX: PIN_W / 2 + 8, maxX: box.w - PIN_W / 2 - 8, minY: insetTop + PIN_H / 2, maxY: box.h - insetBottom - PIN_H / 2 });
  }, [pins, center, pxPerKm, cx, cy, box.w, box.h, insetTop, insetBottom]);

  const hidden = placed.filter((p) => p === null).length;
  return (
    <View style={styles.root} onLayout={onLayout}>
      {box.w > 0 ? (
        <>
          <MapStreets w={box.w} h={box.h} />
          {!decorOnly ? (
            <>
              <View pointerEvents="none" style={[styles.abs, { left: cx - zoneR, top: cy - zoneR }]}>
                <Svg width={zoneR * 2} height={zoneR * 2}>
                  <Circle cx={zoneR} cy={zoneR} r={zoneR - 1} fill={alpha(color.link, 0.04)} stroke={alpha(color.link, 0.35)} strokeWidth={1.5} />
                </Svg>
              </View>
              {meLabel ? (
                <Anchor x={cx} y={cy} w={80}>
                  <View style={styles.me}>
                    <Text variant="bodyBold" size={15}>
                      {meLabel}
                    </Text>
                  </View>
                </Anchor>
              ) : null}
              {note ? (
                <Anchor x={cx + 40} y={cy + 52} w={Math.min(320, box.w - 32)}>
                  <View style={styles.note}>
                    <Text variant="bodyBold" size={15} color={color.dark}>
                      {note}
                    </Text>
                  </View>
                </Anchor>
              ) : null}
            </>
          ) : null}
          {pins.map((p, i) => {
            const at = placed[i];
            if (!at) return null;
            const { key, position: _position, ...pin } = p;
            return (
              <View key={key} style={[styles.abs, { left: at.x - PIN_W / 2, top: at.y - PIN_H / 2, width: PIN_W, zIndex: p.selected ? 2 : 1 }]}>
                <PlanPin {...pin} maxWidth={PIN_W} />
              </View>
            );
          })}
          {hidden > 0 && moreLabel && onMore ? (
            <View style={[styles.abs, styles.moreWrap, { top: box.h - insetBottom - 48 }]} pointerEvents="box-none">
              <Pressable onPress={onMore} accessibilityRole="button" accessibilityLabel={moreLabel(hidden)} style={styles.more}>
                <Text variant="bodyBold" size={14}>
                  {moreLabel(hidden)}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function Anchor({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) {
  return (
    <View pointerEvents="none" style={[styles.anchor, { left: Math.max(8, x - w / 2), top: y - 20, width: w }]}>
      {children}
    </View>
  );
}

const styles = themed(() => ({
  root: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: extra.map.ground, overflow: 'hidden' },
  abs: { position: 'absolute' },
  anchor: { position: 'absolute', alignItems: 'center' },
  me: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.chip, backgroundColor: color.card },
  moreWrap: { left: 0, right: 0, alignItems: 'center' },
  more: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: color.panel, ...shadow.soft },
  note: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.compact, backgroundColor: color.accent },
}));
