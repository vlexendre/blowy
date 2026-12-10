import { View } from 'react-native';

import { Chip } from '../atoms/Chip';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, themed } from '../theme';

export interface KnownSection {
  key: string;
  /** « Tes réponses », « Ta façon de t’occuper de lui ». */
  label: string;
  chips: readonly string[];
  /** Ligne grise quand il n'y a pas encore de puce (« Nino apprend encore… »). */
  empty?: string | null;
  /** Lien à droite du libellé (« Modifier »). */
  actionLabel?: string;
  onAction?: () => void;
}

export interface KnownCardProps {
  /** « Ce que Nino sait de toi ». */
  title: string;
  sections: readonly KnownSection[];
  /** « Nino s’en sert pour composer tes tablées. » */
  note?: string | null;
  /** « Repartir de zéro » (la confirmation est demandée par l'écran). */
  resetLabel?: string;
  onReset?: () => void;
  resetDisabled?: boolean;
}

/**
 * « Ce que Nino sait de toi » (V7-Moi) : des puces par section, posées sur le fond (pas de carte), un lien par section,
 * une ligne qui dit à quoi ça sert, puis « Repartir de zéro ». Rien de chiffré, aucune jauge.
 */
export function KnownCard({ title, sections, note, resetLabel, onReset, resetDisabled }: KnownCardProps) {
  return (
    <View style={styles.root}>
      <Text variant="bodyBold" size={20} accessibilityRole="header">
        {title}
      </Text>
      {sections.map((s) => (
        <View key={s.key} style={styles.section}>
          <View style={styles.head}>
            <Text size={15} muted style={styles.label}>
              {s.label}
            </Text>
            {s.actionLabel && s.onAction ? (
              <Pressable onPress={s.onAction} accessibilityRole="link" accessibilityLabel={`${s.actionLabel}, ${s.label}`} style={styles.link}>
                <Text variant="bodyBold" size={16} style={styles.underline}>
                  {s.actionLabel}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {s.chips.length ? (
            <View style={styles.chips}>
              {s.chips.map((c) => (
                <Chip key={c} label={c} tone="glass" size="md" />
              ))}
            </View>
          ) : s.empty ? (
            <Text size={15} muted>
              {s.empty}
            </Text>
          ) : null}
        </View>
      ))}
      {note ? (
        <Text size={15} muted>
          {note}
        </Text>
      ) : null}
      {resetLabel && onReset ? (
        <Pressable onPress={onReset} disabled={resetDisabled} accessibilityRole="button" accessibilityLabel={resetLabel} style={styles.reset}>
          <Text variant="bodyBold" size={16} color={color.danger} style={styles.underline}>
            {resetLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  root: { gap: 12 },
  section: { gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
  label: { flexShrink: 1 },
  link: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reset: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  underline: { textDecorationLine: 'underline' },
}));
