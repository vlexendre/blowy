import type { ReactNode } from 'react';
import { View } from 'react-native';

import { color, themed } from '../theme';

export interface DayTimelineItem {
  key: string;
  /** Étape en cours (anneau d'accent) ; sinon anneau discret. Faite : disque plein. */
  state: 'done' | 'current' | 'next';
  node: ReactNode;
}

/**
 * « Ta journée » (passe « chaleur ») : les blocs de l'accueil reliés par un fil à gauche (séance → ta personne du
 * jour → ce soir). Décor : chaque bloc se lit seul ; l'ordre suffit à VoiceOver.
 */
export function DayTimeline({ items }: { items: readonly DayTimelineItem[] }) {
  return (
    <View style={styles.root}>
      {items.map((it, i) => (
        <View key={it.key} style={styles.row}>
          <View style={styles.rail} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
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
  rail: { width: MARK, alignItems: 'center', paddingTop: 18 },
  mark: { width: MARK, height: MARK, borderRadius: MARK / 2 },
  done: { backgroundColor: color.white },
  current: { borderWidth: 2, borderColor: color.link },
  next: { borderWidth: 2, borderColor: color.mute },
  line: { position: 'absolute', top: 36, bottom: -30, width: 2, backgroundColor: color.line },
  node: { flex: 1, minWidth: 0 },
}));
