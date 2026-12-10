import { useState } from 'react';
import { type LayoutChangeEvent, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { type Indicator, useActiveInk, useIndicator, useIndicatorStyle } from '../motion/indicator';
import { useUiStrings } from '../lib/strings';
import { color, radius, space, themed, shadow, theme } from '../theme';

export interface SegmentedTabItem<K extends string = string> {
  key: K;
  label: string;
  badge?: boolean;
}

export interface SegmentedTabsProps<K extends string = string> {
  /** Les onglets (dans un lien : aujourd'hui · chat · souvenirs). */
  items: readonly SegmentedTabItem<K>[];
  activeKey: K;
  onChange: (key: K) => void;
  style?: StyleProp<ViewStyle>;
}

/** Piste de 36 pt : curseur de 32 pt à 2 pt du bord (rayon concentrique). */
const PAD = 2;
const GAP = 0;
const THUMB = 32;

function TabLabel({ label, indicator, index }: { label: string; indicator: Indicator; index: number }) {
  const ink = useActiveInk(indicator, index);
  return (
    <View>
      <Animated.View style={ink.off}>
        <Text variant="bodyBold" size={15} color={color.mute} numberOfLines={1}>
          {label}
        </Text>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, ink.on]}>
        <Text variant="bodyBold" size={15} color={color.white} numberOfLines={1}>
          {label}
        </Text>
      </Animated.View>
    </View>
  );
}

/**
 * Contrôle segmenté compact iOS (« Chat | Le lien », variante A) : piste pilule de 36 pt sur la surface, sans carte ;
 * curseur pilule de 32 pt (blanc à ombre douce en clair, gris moyen en sombre, jamais l'encre pleine) qui glisse en
 * ressort vers l'onglet actif. Libellés 15 pt semi-gras, encre si actif, secondaire sinon ; cible de 44 pt ; VoiceOver
 * lit « Chat, 1 sur 2, sélectionné ».
 */
export function SegmentedTabs<K extends string>({ items, activeKey, onChange, style }: SegmentedTabsProps<K>) {
  const uiStrings = useUiStrings();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, items.findIndex((i) => i.key === activeKey));
  const seg = items.length ? (width - PAD * 2 - GAP * (items.length - 1)) / items.length : 0;
  const indicator = useIndicator(index);
  const thumb = useIndicatorStyle(indicator, seg + GAP);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View accessibilityRole="tablist" onLayout={onLayout} style={[styles.base, style]}>
      {width > 0 ? <Animated.View style={[styles.thumb, { width: seg }, thumb]} /> : null}
      {items.map((item, i) => {
        const on = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={`${item.label}, ${uiStrings.position(i + 1, items.length)}`}
            accessibilityState={{ selected: on }}
            haptic="selection"
            scaleTo={0.97}
            hitSlop={(44 - THUMB) / 2}
            onPress={() => {
              if (!on) onChange(item.key);
            }}
            style={styles.tab}
          >
            <TabLabel label={item.label} indicator={indicator} index={i} />
            {item.badge && !on ? <View style={styles.dot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() => ({
  base: { flexDirection: 'row', gap: GAP, padding: PAD, height: THUMB + PAD * 2, borderRadius: radius.pill, backgroundColor: color.card },
  thumb: { position: 'absolute', top: PAD, height: THUMB, left: PAD, borderRadius: radius.pill, backgroundColor: theme.segment, ...shadow.card },
  tab: { flex: 1, height: THUMB, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.xs, borderRadius: radius.pill },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.link },
}));
