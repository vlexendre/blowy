import { View } from 'react-native';

import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, radius, theme, themed } from '../theme';

export interface HabitRowProps {
  title: string;
  /** Le rythme (« 3 fois par semaine », « Chaque soir »). */
  subtitle: string;
  /** Picto de l'habitude (emoji du catalogue). */
  emoji?: string;
  /** À faire maintenant : bouton jaune (« Valider »). */
  action?: { label: string; onPress: () => void; loading?: boolean } | null;
  /** Faite aujourd'hui : pastille grise (« Fait »). */
  doneLabel?: string | null;
  /** La semaine en pastilles : `filled` sur `total` (jaune : tenu). */
  week: { filled: number; total: number; accessibilityLabel: string };
  /** La phrase du minimoa sur la dernière preuve. */
  line?: string | null;
  /** Lien discret « Régler » (rythme, arrêter). */
  settings?: { label: string; onPress: () => void; accessibilityLabel: string } | null;
}

/**
 * Une habitude (W-B6) : picto, nom, rythme, et à droite « Valider » (jaune) ou « Fait » (gris) ; dessous, la semaine en
 * pastilles de 22 pt, jaunes pour les fois tenues.
 */
export function HabitRow({ title, subtitle, emoji, action, doneLabel, week, line, settings }: HabitRowProps) {
  const total = Math.max(0, Math.min(7, week.total));
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Text size={30} accessible={false}>
            {emoji ?? ''}
          </Text>
        </View>
        <View style={styles.texts}>
          <Text variant="bodyHeavy" size={16} numberOfLines={2}>
            {title}
          </Text>
          <Text size={13} color={color.mute} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        {action ? (
          <Pressable onPress={action.onPress} disabled={action.loading} style={styles.validate} accessibilityLabel={action.label}>
            <Text variant="bodyHeavy" size={14} color={color.dark}>
              {action.label}
            </Text>
          </Pressable>
        ) : doneLabel ? (
          <View style={styles.done}>
            <Text variant="bodyHeavy" size={14} color={color.mute}>
              {doneLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.foot}>
        <View style={styles.dots} accessible accessibilityRole="image" accessibilityLabel={week.accessibilityLabel}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={[styles.dot, i < week.filled ? styles.dotOn : null]} />
          ))}
        </View>
        {settings ? (
          <Pressable onPress={settings.onPress} accessibilityLabel={settings.accessibilityLabel} style={styles.settings}>
            <Text variant="bodyBold" size={13} color={color.mute} style={styles.settingsText}>
              {settings.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {line ? (
        <Text size={13} color={color.mute} style={styles.line}>
          {line}
        </Text>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  card: {
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 10,
    gap: 10,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: theme.verre.filet,
    backgroundColor: color.panel,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  icon: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, minWidth: 0, gap: 2 },
  validate: { height: 44, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  done: { height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', paddingLeft: 64, gap: 8 },
  dots: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dot: { width: 22, height: 22, borderRadius: 11, backgroundColor: color.card },
  dotOn: { backgroundColor: color.accent },
  line: { paddingLeft: 64 },
  settings: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  settingsText: { textDecorationLine: 'underline' },
}));
