import type { ReactElement } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import Svg, { Circle, Path } from 'react-native-svg';

import { useInk } from '../lib/ink';

/** Pictogrammes d'interface dessinés en vues (l'étoile seule est un tracé SVG). */
export const GLYPHS = [
  'back',
  'chevron',
  'down',
  'plus',
  'close',
  'check',
  'send',
  'arrow',
  'lock',
  'unlock',
  'bell',
  'star',
  'heart',
  'chat',
  'person',
  'people',
  'play',
  'share',
  'camera',
  'dot',
  'more',
  'copy',
  'pin',
  'gear',
  'minimoa',
  'hanger',
  'sun',
  'clock',
  'people2',
  'sofa',
  'list',
  'shield',
  'eye',
  'route',
  'link',
  'minus',
] as const;
export type GlyphName = (typeof GLYPHS)[number];

export interface GlyphProps {
  name: GlyphName;
  /** Côté de la boîte, en points. Défaut 20. */
  size?: number;
  color?: string;
  /** Version pleine (onglet actif) pour chat / person / people. */
  filled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Glyph({ name, size = 20, color, filled = false, style }: GlyphProps) {
  const ink = useInk();
  const c = color ?? ink;
  const sw = Math.max(2, Math.round(size * 0.12));
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[{ width: size, height: size }, styles.box, style]}>
      {draw(name, size, c, sw, filled)}
    </View>
  );
}

function chevron(s: number, c: string, sw: number, dir: 'left' | 'right' | 'down' | 'up'): ReactElement {
  const a = s * 0.42;
  const nudge = s * 0.1;
  const spec: Record<typeof dir, { borders: ViewStyle; transform: ViewStyle['transform'] }> = {
    left: { borders: { borderLeftWidth: sw, borderBottomWidth: sw }, transform: [{ translateX: nudge }, { rotate: '45deg' }] },
    right: { borders: { borderTopWidth: sw, borderRightWidth: sw }, transform: [{ translateX: -nudge }, { rotate: '45deg' }] },
    down: { borders: { borderLeftWidth: sw, borderBottomWidth: sw }, transform: [{ translateY: -nudge }, { rotate: '-45deg' }] },
    up: { borders: { borderLeftWidth: sw, borderTopWidth: sw }, transform: [{ translateY: nudge }, { rotate: '45deg' }] },
  };
  const { borders, transform } = spec[dir];
  return <View style={[{ width: a, height: a, borderColor: c, borderRadius: sw / 3, transform }, borders]} />;
}

function bar(w: number, h: number, c: string, rotate = '0deg'): ViewStyle {
  return { position: 'absolute', width: w, height: h, borderRadius: h / 2, backgroundColor: c, transform: [{ rotate }] };
}

function triangle(w: number, h: number, c: string, rotate: string): ReactElement {
  return (
    <View
      style={{
        width: 0,
        height: 0,
        borderLeftWidth: w / 2,
        borderRightWidth: w / 2,
        borderBottomWidth: h,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: c,
        transform: [{ rotate }],
      }}
    />
  );
}

function heart(s: number, c: string): ReactElement {
  const w = s * 0.52;
  const h = s * 0.8;
  const lobe: ViewStyle = { position: 'absolute', top: 0, width: w, height: h, backgroundColor: c, borderTopLeftRadius: w, borderTopRightRadius: w };
  return (
    <View style={{ width: s, height: s * 0.9, marginTop: s * 0.1 }}>
      <View style={[lobe, { left: s * 0.5, transform: [{ rotate: '-45deg' }], transformOrigin: '0% 100%' }]} />
      <View style={[lobe, { left: s * 0.5 - w, transform: [{ rotate: '45deg' }], transformOrigin: '100% 100%' }]} />
    </View>
  );
}

function person(s: number, c: string, sw: number, filled: boolean, scale = 1): ReactElement {
  const head = s * 0.36 * scale;
  const bodyW = s * 0.74 * scale;
  const bodyH = s * 0.32 * scale;
  return (
    <View style={styles.center}>
      <View style={{ width: head, height: head, borderRadius: head, borderWidth: sw, borderColor: c, backgroundColor: filled ? c : 'transparent' }} />
      <View
        style={{
          marginTop: s * 0.06 * scale,
          width: bodyW,
          height: bodyH,
          borderTopLeftRadius: bodyW,
          borderTopRightRadius: bodyW,
          borderWidth: sw,
          borderBottomWidth: 0,
          borderColor: c,
          backgroundColor: filled ? c : 'transparent',
        }}
      />
    </View>
  );
}

function draw(name: GlyphName, s: number, c: string, sw: number, filled: boolean): ReactElement {
  switch (name) {
    case 'back':
      return chevron(s, c, sw, 'left');
    case 'chevron':
      return chevron(s, c, sw, 'right');
    case 'down':
      return chevron(s, c, sw, 'down');
    case 'plus':
      return (
        <>
          <View style={bar(s * 0.7, sw, c)} />
          <View style={bar(sw, s * 0.7, c)} />
        </>
      );
    case 'close':
      return (
        <>
          <View style={bar(s * 0.72, sw, c, '45deg')} />
          <View style={bar(s * 0.72, sw, c, '-45deg')} />
        </>
      );
    case 'check':
      return (
        <View
          style={{
            width: s * 0.3,
            height: s * 0.56,
            borderRightWidth: sw,
            borderBottomWidth: sw,
            borderColor: c,
            transform: [{ translateY: -s * 0.06 }, { rotate: '45deg' }],
          }}
        />
      );
    case 'send':
      return (
        <View style={{ transform: [{ rotate: '45deg' }, { translateY: s * 0.04 }] }}>
          {triangle(s * 0.62, s * 0.74, c, '0deg')}
        </View>
      );
    case 'arrow':
      return (
        <>
          <View style={bar(s * 0.7, sw, c)} />
          <View style={{ position: 'absolute', right: s * 0.12 }}>{chevron(s * 0.9, c, sw, 'right')}</View>
        </>
      );
    case 'lock':
      return (
        <View style={styles.center}>
          <View style={{ width: s * 0.42, height: s * 0.36, borderWidth: sw, borderBottomWidth: 0, borderColor: c, borderTopLeftRadius: s, borderTopRightRadius: s }} />
          <View style={{ width: s * 0.66, height: s * 0.46, borderRadius: s * 0.1, backgroundColor: c }} />
        </View>
      );
    case 'unlock':
      // Cadenas ouvert : l'anse relevée et décalée à droite.
      return (
        <View style={styles.center}>
          <View style={{ width: s * 0.42, height: s * 0.34, borderWidth: sw, borderBottomWidth: 0, borderColor: c, borderTopLeftRadius: s, borderTopRightRadius: s, transform: [{ translateX: s * 0.2 }, { translateY: -s * 0.06 }] }} />
          <View style={{ width: s * 0.66, height: s * 0.46, borderRadius: s * 0.1, backgroundColor: c }} />
        </View>
      );
    case 'bell':
      return (
        <View style={[styles.center, { paddingTop: s * 0.04 }]}>
          <View style={{ width: s * 0.58, height: s * 0.5, backgroundColor: c, borderTopLeftRadius: s, borderTopRightRadius: s, borderBottomLeftRadius: s * 0.04, borderBottomRightRadius: s * 0.04 }} />
          <View style={{ width: s * 0.82, height: s * 0.12, borderRadius: s, backgroundColor: c, marginTop: -s * 0.02 }} />
          <View style={{ width: s * 0.2, height: s * 0.12, borderBottomLeftRadius: s, borderBottomRightRadius: s, backgroundColor: c, marginTop: s * 0.04 }} />
        </View>
      );
    case 'star':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path
            d="M12 2.6l2.82 5.92 6.48.82-4.76 4.48 1.2 6.42L12 17.1l-5.74 3.14 1.2-6.42L2.7 9.34l6.48-.82z"
            fill={c}
            stroke={c}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'pin':
      // Épingle de carte (onglet Carte).
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" stroke={c} strokeWidth={2.2} fill={filled ? c : 'none'} strokeLinejoin="round" />
          <Path d="M12 7.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z" stroke={filled ? 'none' : c} strokeWidth={2.2} fill={filled ? 'white' : 'none'} />
        </Svg>
      );
    case 'gear':
      // Réglages (en-tête de Moi).
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          {/* Engrenage au trait (forme des réglages d'iOS), jamais un soleil. */}
          <Circle cx={12} cy={12} r={3} stroke={c} strokeWidth={2} fill="none" />
          <Path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
            stroke={c}
            strokeWidth={1.8}
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      );
    case 'heart':
      return heart(s, c);
    case 'minimoa':
      // Tête de minimoa à antennes (onglet Minimoa, V6-GAccueil) ; pleine sur l'onglet actif.
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M4.5 19.5c0-6 3.4-10 7.5-10s7.5 4 7.5 10z" stroke={c} strokeWidth={2.2} fill={filled ? c : 'none'} strokeLinejoin="round" />
          <Path d="M9.5 9.8L7.6 4.6M14.5 9.8l1.9-5.2" stroke={c} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          <Path d="M7.4 2.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2zM16.6 2.4a1.6 1.6 0 1 0 0 3.2a1.6 1.6 0 1 0 0-3.2z" fill={c} />
        </Svg>
      );
    case 'chat':
      return (
        <View style={{ width: s * 0.86, height: s * 0.8 }}>
          <View style={{ width: s * 0.86, height: s * 0.62, borderRadius: s * 0.16, borderWidth: sw, borderColor: c, backgroundColor: filled ? c : 'transparent' }} />
          <View style={{ position: 'absolute', left: s * 0.12, top: s * 0.5 }}>{triangle(s * 0.28, s * 0.28, c, '180deg')}</View>
        </View>
      );
    case 'person':
      return person(s, c, sw, filled);
    case 'people':
      return (
        <View style={styles.row}>
          {person(s, c, sw, filled, 0.62)}
          <View style={{ marginLeft: s * 0.02 }}>{person(s, c, sw, filled, 0.62)}</View>
        </View>
      );
    case 'play':
      return <View style={{ marginLeft: s * 0.1 }}>{triangle(s * 0.66, s * 0.6, c, '90deg')}</View>;
    case 'copy':
      // Deux cartes décalées (maquette V6-Invite : « copier »).
      return (
        <View style={{ width: s, height: s }}>
          <View style={{ position: 'absolute', left: s * 0.12, top: s * 0.12, width: s * 0.52, height: s * 0.52, borderWidth: sw, borderRightWidth: 0, borderBottomWidth: 0, borderColor: c, borderTopLeftRadius: s * 0.1 }} />
          <View style={{ position: 'absolute', right: s * 0.12, bottom: s * 0.12, width: s * 0.52, height: s * 0.52, borderWidth: sw, borderColor: c, borderRadius: s * 0.12 }} />
        </View>
      );
    case 'share':
      return (
        <View style={[styles.center, { width: s, height: s }]}>
          <View style={{ position: 'absolute', bottom: s * 0.08, width: s * 0.72, height: s * 0.4, borderWidth: sw, borderTopWidth: 0, borderColor: c, borderBottomLeftRadius: s * 0.12, borderBottomRightRadius: s * 0.12 }} />
          <View style={[bar(sw, s * 0.6, c), { top: s * 0.08 }]} />
          <View style={{ position: 'absolute', top: s * 0.08 }}>{chevron(s * 0.7, c, sw, 'up')}</View>
        </View>
      );
    case 'camera':
      return (
        <View style={[styles.center, { width: s * 0.9, height: s * 0.66, borderRadius: s * 0.16, borderWidth: sw, borderColor: c }]}>
          <View style={{ width: s * 0.3, height: s * 0.3, borderRadius: s, borderWidth: sw, borderColor: c }} />
        </View>
      );
    case 'dot':
      return <View style={{ width: s * 0.45, height: s * 0.45, borderRadius: s, backgroundColor: c }} />;
    case 'hanger':
      // Cintre au trait (« Garde-robe », façon SF Symbols).
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M12 7.2a2.2 2.2 0 1 1 2.2-2.2c0 1.2-1 1.7-2.2 2.6v1.2M12 8.8 3.4 15.2c-.9.7-.4 2 .7 2h15.8c1.1 0 1.6-1.3.7-2L12 8.8z" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'sun':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={4} stroke={c} strokeWidth={1.9} fill="none" />
          <Path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke={c} strokeWidth={1.9} strokeLinecap="round" />
        </Svg>
      );
    case 'clock':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={8.6} stroke={c} strokeWidth={1.9} fill="none" />
          <Path d="M12 7.4V12l3 1.8" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'people2':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Circle cx={9} cy={8.5} r={3.2} stroke={c} strokeWidth={1.8} fill="none" />
          <Path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14.4c1.9.6 3.1 2.2 3.5 4.6" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </Svg>
      );
    case 'sofa':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11M3.5 11a1.5 1.5 0 0 1 1.5 1.5V14h14v-1.5a1.5 1.5 0 1 1 3 0V17a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-4.5A1.5 1.5 0 0 1 3.5 11zM5 18v1.5M19 18v1.5" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'list':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'shield':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M12 3l7 3v5.5c0 4.3-3 8-7 9.5-4-1.5-7-5.2-7-9.5V6z" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'eye':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'link':
      // Deux maillons (« Ce qu’il en reste : 2 liens »).
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'route':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M20.5 3.5L3.5 10.5l7 2.5 2.5 7z" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'minus':
      return (
        <Svg width={s} height={s} viewBox="0 0 24 24">
          <Path d="M5 12h14" stroke={c} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'more':
      return (
        <View style={[styles.rowCenter, { gap: s * 0.12 }]}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: s * 0.18, height: s * 0.18, borderRadius: s, backgroundColor: c }} />
          ))}
        </View>
      );
  }
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  rowCenter: { flexDirection: 'row', alignItems: 'center' },
});
