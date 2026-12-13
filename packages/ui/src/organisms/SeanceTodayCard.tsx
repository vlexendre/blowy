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
 * Bloc « questions du jour » de l'accueil (W-Accueil) : une carte en rangée, le thème du jour, « 5 questions du jour »,
 * sa promesse, et « Répondre » à droite ; faite, une coche et « Séance faite ».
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
    <Card padding="none" style={styles.todo}>
      {chip ? <View style={styles.rank}>{chip}</View> : null}
      <View style={styles.todoRow}>
        <View style={styles.grow}>
          <Text size={13} muted numberOfLines={1}>
            {todo.kicker}
          </Text>
          <Text variant="bodyBold" size={17} style={styles.title} accessibilityRole="header">
            {todo.title}
          </Text>
          {todo.line && !compact ? (
            <Text size={13} muted style={styles.line}>
              {todo.line}
            </Text>
          ) : null}
        </View>
        <Button label={todo.startLabel} onPress={todo.onStart} size="md" block={false} labelSize={16} style={styles.start} />
      </View>
    </Card>
  );
}

const styles = themed(() => ({
  // W-Accueil : une rangée, le texte à gauche, « Répondre » à droite (marge intérieure 12, 18 à gauche).
  todo: { paddingLeft: 18, paddingRight: 12, paddingVertical: 12, gap: 8 },
  todoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
  title: { lineHeight: 24 },
  line: { marginTop: 2, lineHeight: 19 },
  start: { paddingHorizontal: 20 },
  done: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingRight: 12, paddingVertical: 4 },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent },
}));
