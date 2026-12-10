import { View } from 'react-native';

import { Chip } from '../atoms/Chip';
import { PetBadge } from '../atoms/PetBadge';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, petTint, radius, themed } from '../theme';
import type { PetLook } from '../types';

export interface NinoQuestionCardProps {
  pet: PetLook;
  /** « La question de Nino ». */
  kicker: string;
  question: string;
  choices: readonly { key: string; label: string }[];
  onChoose: (key: string) => void;
  /** « Passer ». */
  skipLabel: string;
  onSkip: () => void;
  /** Répondu : « Noté. Je m’en servirai. » à la place des choix. */
  done?: string | null;
  busy?: boolean;
}

/** « La question de Nino » (V7-Moi, V7-Plan `partant`) : une question, deux pilules de 44 pt, « Passer ». */
export function NinoQuestionCard({ pet, kicker, question, choices, onChoose, skipLabel, onSkip, done, busy }: NinoQuestionCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <PetBadge species={pet.species} outfit={pet.outfit} size={32} background={petTint[pet.species]} />
        <Text size={15} muted style={styles.grow}>
          {kicker}
        </Text>
      </View>
      <Text variant="bodyBold" size={18}>
        {question}
      </Text>
      {done ? (
        <Text size={16} accessibilityLiveRegion="polite">
          {done}
        </Text>
      ) : (
        <View style={styles.row}>
          {choices.map((c) => (
            <Chip key={c.key} label={c.label} tone="glass" size="lg" onPress={busy ? undefined : () => onChoose(c.key)} />
          ))}
          <Pressable onPress={onSkip} accessibilityRole="button" accessibilityLabel={skipLabel} style={styles.skip}>
            <Text size={15} muted style={styles.underline}>
              {skipLabel}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = themed(() => ({
  card: { padding: 14, gap: 10, borderRadius: radius.card, backgroundColor: color.panel },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flexShrink: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  skip: { minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: 6 },
  underline: { textDecorationLine: 'underline' },
}));
