import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { color, themed } from '../theme';

export interface DayTimelineItem {
  key: string;
  /** Étape en cours (anneau d'accent) ; sinon anneau discret. Faite : disque plein. */
  state: 'done' | 'current' | 'next';
  node: ReactNode;
  /** Hauteur du centre du point sur la carte (pt à la taille de texte de base) : il suit la taille du texte. */
  markTop?: number;
}

/**
 * « Ta journée » (passe « chaleur ») : les blocs de l'accueil reliés par un fil à gauche (séance → ta personne du
 * jour → ce soir). Décor : chaque bloc se lit seul ; l'ordre suffit à VoiceOver.
 */
export function DayTimeline({ items }: { items: readonly DayTimelineItem[] }) {
  const scale = Math.min(useWindowDimensions().fontScale || 1, 2);
  return (
    <View style={styles.root}>
      {items.map((it, i) => (
        <View key={it.key} style={styles.row}>
          <View style={[styles.rail, { paddingTop: Math.round((it.markTop ?? 20) * scale) - MARK / 2 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={[styles.mark, it.state === 'done' ? styles.done : it.state === 'current' ? styles.current : styles.next]} />
            {i < items.length - 1 ? <View style={styles.line} /> : null}
          </View>
          <View style={styles.node}>{it.node}</View>
        </View>
      ))}
    </View>
  );
}

const MARK = 16;
const styles = themed(() => ({
  root: { gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  rail: { width: MARK, alignItems: 'center' },
  mark: { width: MARK, height: MARK, borderRadius: MARK / 2 },
  done: { backgroundColor: color.white },
  current: { borderWidth: 2, borderColor: color.link },
  next: { borderWidth: 2, borderColor: color.mute },
  line: { flex: 1, width: 2, marginTop: 4, marginBottom: -16, backgroundColor: color.line },
  node: { flex: 1, minWidth: 0 },
}));
