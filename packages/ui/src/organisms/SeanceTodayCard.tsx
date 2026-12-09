import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Card } from '../atoms/Card';
import { Glyph } from '../atoms/Glyph';
import { Text } from '../atoms/Text';
import { StreakChip, type StreakChipProps } from '../molecules/StreakChip';
import { color, themed } from '../theme';

export interface SeanceTodayCardProps {
  /** Séance à faire : surtitre (« Séance du jour · 2 min »), titre du jour, ligne de promesse, bouton. Absent : faite. */
  todo?: {
    kicker: string;
    title: string;
    /** Promesse en une ligne (cachée sur petit écran). */
    line?: string | null;
    startLabel: string;
    onStart: () => void;
  } | null;
  /** Séance faite (« Séance faite »). */
  doneLabel: string;
  /** Série (`StreakChip`), à partir de 2 jours. */
  streak?: StreakChipProps | null;
  /** Série compacte (passe « chaleur », `StreakDots`) : remplace la puce quand elle est donnée. */
  streakSlot?: ReactNode;
  /** Petit écran (375 × 667) : ligne de promesse cachée, marges resserrées. */
  compact?: boolean;
}

/**
 * Bloc « séance du jour » de l'accueil (V7-Accueil) : carte blanche ; à faire, une rangée (surtitre + puce de série),
 * le titre du jour, sa promesse et le bouton principal (rayon concentrique) ; faite, une coche et « Séance faite ».
 */
export function SeanceTodayCard({ todo, doneLabel, streak, streakSlot, compact = false }: SeanceTodayCardProps) {
  const chip = streakSlot ?? (streak ? <StreakChip {...streak} /> : null);
  if (!todo) {
    return (
      <Card padding="none" style={styles.done}>
        <View style={styles.check}>
          <Glyph name="check" size={13} color={color.dark} />
        </View>
        <Text variant="bodyBold" size={15} style={styles.grow} accessibilityRole="header">
          {doneLabel}
        </Text>
        {chip}
      </Card>
    );
  }
  return (
    <Card padding="md" style={compact ? styles.todoCompact : styles.todo}>
      <View style={styles.rank}>
        <Text variant="bodyBold" size={13} style={styles.grow} numberOfLines={1}>
          {todo.kicker}
        </Text>
        {chip}
      </View>
      <Text variant="bodyBold" size={20} style={styles.title} accessibilityRole="header">
        {todo.title}
      </Text>
      {todo.line && !compact ? (
        <Text size={14} muted style={styles.line}>
          {todo.line}
        </Text>
      ) : null}
      <Button label={todo.startLabel} onPress={todo.onStart} style={styles.start} />
    </Card>
  );
}

const styles = themed(() => ({
  todo: { paddingHorizontal: 16, paddingVertical: 14 },
  todoCompact: { paddingHorizontal: 16, paddingVertical: 10 },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: -6 },
  grow: { flex: 1, minWidth: 0 },
  title: { lineHeight: 24 },
  line: { marginTop: 2, lineHeight: 19 },
  start: { marginTop: 12 },
  done: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingRight: 12, paddingVertical: 4 },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent },
}));
