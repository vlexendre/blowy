import { View } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { hitSlopFor } from '../lib/styles';
import { color, extra, shadow, size, themed, veil } from '../theme';

export interface SeanceBarProps {
  /** Réponses données (un segment de plus à chaque « Continuer »). */
  step: number;
  total: number;
  onClose: () => void;
  closeLabel: string;
  /** « Question 2 sur 5 ». */
  accessibilityLabel: string;
  /** « Je passe » (lien souligné à droite) ; absent : rien. */
  skip?: { label: string; onPress: () => void; accessibilityHint?: string } | null;
  /** À la place des segments (fin de séance) : « Séance faite · 13 jours d’affilée », avec sa coche. */
  done?: string | null;
}

/**
 * Haut de la séance (V7-Seance) : la croix (rond de 44 pt, carte cerclée), cinq segments (faits à l'encre, à venir sur
 * la surface), « Je passe » souligné. En fin de séance, la ligne « Séance faite » remplace les segments.
 */
export function SeanceBar({ step, total, onClose, closeLabel, accessibilityLabel, skip, done }: SeanceBarProps) {
  return (
    <View style={styles.row}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} scaleTo={0.92} style={styles.close}>
        <Glyph name="close" size={16} color={color.white} />
      </Pressable>
      {done ? (
        <View style={styles.done} accessible accessibilityRole="header">
          <View style={styles.check}>
            <Glyph name="check" size={11} color={color.dark} />
          </View>
          <Text variant="bodyBold" size={15} numberOfLines={2} maxFontSizeMultiplier={1.6} style={styles.grow}>
            {done}
          </Text>
        </View>
      ) : (
        <View style={styles.segments} accessible accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel} accessibilityValue={{ min: 0, max: total, now: step }}>
          {Array.from({ length: total }, (_, i) => (
            <View key={i} style={[styles.segment, i < step ? styles.segmentDone : null]} />
          ))}
        </View>
      )}
      {skip && !done ? (
        <Pressable onPress={skip.onPress} accessibilityRole="button" accessibilityLabel={skip.label} accessibilityHint={skip.accessibilityHint} hitSlop={hitSlopFor(20)} scaleTo={0.96} style={styles.skip}>
          <Text variant="bodyBold" size={15} maxFontSizeMultiplier={1.6} style={styles.skipText}>
            {skip.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: size.touch, marginTop: 6 },
  close: {
    width: size.touch,
    height: size.touch,
    borderRadius: size.touch / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.panel,
    borderWidth: 1,
    borderColor: veil.line,
    ...shadow.card,
  },
  segments: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: color.card, borderWidth: 1, borderColor: extra.trait },
  segmentDone: { backgroundColor: color.accent, borderColor: color.accent },
  skip: { minHeight: size.touch, minWidth: size.touch, justifyContent: 'center', alignItems: 'flex-end' },
  skipText: { textDecorationLine: 'underline' },
  done: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  check: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent },
  grow: { flex: 1, minWidth: 0 },
}));
