import type { Outfit, Species } from '@blowy/domain';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { PetBadge } from '../atoms/PetBadge';
import { Text } from '../atoms/Text';
import { color, petTint, radius, shadow, themed } from '../theme';

export interface PlanStoryCardProps {
  pet: { species: Species; outfit?: Outfit | null };
  title: string;
  /** Trois phrases au plus, une par famille de faits (ADR C4). */
  lines: readonly string[];
  shareLabel?: string;
  onShare?: () => void;
}

/** L'histoire de la tablée (tablée confirmée) : ce que le minimoa a remarqué, en trois phrases au plus. */
export function PlanStoryCard({ pet, title, lines, shareLabel, onShare }: PlanStoryCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <PetBadge species={pet.species} outfit={pet.outfit} size={40} background={petTint[pet.species]} />
        <Text variant="bodyBold" size={18} accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      </View>
      {lines.map((l, i) => (
        <Text key={i} size={16}>
          {l}
        </Text>
      ))}
      {shareLabel && onShare ? <Button label={shareLabel} variant="link" onPress={onShare} style={styles.link} /> : null}
    </View>
  );
}

const styles = themed(() => ({
  card: { backgroundColor: color.panel, borderRadius: radius.card, padding: 14, gap: 10, ...shadow.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  link: { alignSelf: 'flex-start' },
}));
