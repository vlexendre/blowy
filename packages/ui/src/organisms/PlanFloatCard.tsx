import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { SeatFaces, type SeatFace } from '../molecules/SeatFaces';
import { balanceTitle } from '../lib/balance';
import { color, radius, shadow, themed } from '../theme';

export interface PlanFloatCardProps {
  title: string;
  info: string;
  seats: readonly SeatFace[];
  seatsA11y: string;
  /** Le seul bouton principal (« J’en suis ») ou l'état (« Tu es partant »). */
  action?: ReactNode;
  /** Toucher la carte (hors bouton) ouvre la fiche. */
  onOpen: () => void;
  openA11y: string;
}

/** Carte d'un plan choisi sur la carte du Quartier : titre, une ligne d'info, la tablée, un bouton. */
export function PlanFloatCard({ title, info, seats, seatsA11y, action, onOpen, openA11y }: PlanFloatCardProps) {
  return (
    <View style={styles.card}>
      <Pressable onPress={onOpen} accessibilityLabel={openA11y} scaleTo={1} style={styles.top}>
        <Text variant="bodyBold" size={19} numberOfLines={3}>
          {balanceTitle(title)}
        </Text>
        <Text size={15} muted numberOfLines={1}>
          {info}
        </Text>
        <SeatFaces seats={seats} size={40} accessibilityLabel={seatsA11y} style={styles.seats} />
      </Pressable>
      {action}
    </View>
  );
}

const styles = themed(() => ({
  card: { backgroundColor: color.panel, borderRadius: radius.card, padding: 14, gap: 12, ...shadow.card },
  top: { gap: 4 },
  seats: { marginTop: 8 },
}));
