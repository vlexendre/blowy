import type { ReactNode } from 'react';
import { useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';

import { color, themed } from '../theme';

export interface DayTimelineItem {
  key: string;
  /** Étape en cours (anneau d'accent) ; sinon anneau discret. Faite : disque plein. */
  state: 'done' | 'current' | 'next';
  node: ReactNode;
  /**
   * Hauteur réservée au-dessus de la carte (minimoas qui passent la tête) : le point se centre sur la carte, sous
   * cette bande, quelle que soit la hauteur de la carte et la taille du texte.
   */
  peek?: number;
  /** Centrer le point sur l'en-tête de la carte plutôt que sur toute la carte (« Ce soir » : 6 pt sous le bord, 44 pt). */
  head?: { offset: number; height: number };
}

/**
 * « Ta journée » (passe « chaleur ») : les blocs de l'accueil reliés par un fil à gauche (séance → ta personne du
 * jour → ce soir). Chaque point est posé dans une couche absolue (centré sur sa carte) ; le fil, continu, va d'un point
 * au suivant d'après les mesures des lignes. Décor : chaque bloc se lit seul ; l'ordre suffit à VoiceOver.
 */
export function DayTimeline({ items }: { items: readonly DayTimelineItem[] }) {
  const [rows, setRows] = useState<Record<string, { y: number; h: number }>>({});
  const onRow = (key: string) => (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    setRows((r) => (r[key]?.y === y && r[key]?.h === height ? r : { ...r, [key]: { y, h: height } }));
  };
  // Centre de chaque point, dans le repère de la colonne.
  const centers = items.map((it) => {
    const r = rows[it.key];
    if (!r) return null;
    const peek = it.peek ?? 0;
    return it.head ? r.y + peek + it.head.offset + it.head.height / 2 : r.y + peek + (r.h - peek) / 2;
  });
  return (
    <View style={styles.root}>
      {/* Le fil : un segment continu entre deux points voisins, sous les points. */}
      {centers.slice(0, -1).map((c, i) => {
        const next = centers[i + 1];
        if (c == null || next == null) return null;
        return <View key={`fil-${i}`} pointerEvents="none" style={[styles.line, { top: c, height: next - c }]} />;
      })}
      {items.map((it) => {
        const peek = it.peek ?? 0;
        return (
          <View key={it.key} style={styles.row} onLayout={onRow(it.key)}>
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.markLayer, it.head ? { top: peek + it.head.offset, height: it.head.height, bottom: undefined } : { top: peek, bottom: 0 }]}
            >
              <View testID={`journee-point-${it.key}`} style={[styles.mark, it.state === 'done' ? styles.done : it.state === 'current' ? styles.current : styles.next]} />
            </View>
            <View testID={`journee-bloc-${it.key}`} style={styles.node}>{it.node}</View>
          </View>
        );
      })}
    </View>
  );
}

const MARK = 16;
const RAIL = MARK + 10;
const styles = themed(() => ({
  root: { gap: 12 },
  row: { paddingLeft: RAIL },
  markLayer: { position: 'absolute', left: 0, width: MARK, justifyContent: 'center', alignItems: 'center' },
  mark: { width: MARK, height: MARK, borderRadius: MARK / 2, backgroundColor: color.night },
  done: { backgroundColor: color.white },
  current: { borderWidth: 2, borderColor: color.link },
  next: { borderWidth: 2, borderColor: color.mute },
  line: { position: 'absolute', left: MARK / 2 - 1, width: 2, backgroundColor: color.line },
  node: { minWidth: 0 },
}));
