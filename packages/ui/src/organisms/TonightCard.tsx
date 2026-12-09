import { type ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Glyph } from '../atoms/Glyph';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, radius, shadow, themed } from '../theme';

export interface TonightCardProps {
  /** « Ce soir · 5 plans » : un lien (navigation) vers le Quartier, pas un bouton. */
  title: string;
  titleA11y: string;
  onTitle: () => void;
  /** Une ligne de plan (`PlanRow`) : mon plan de ce soir, ou celui que le minimoa met en avant. */
  row?: ReactNode;
  /** Le bouton principal, seulement quand il n'y en a pas d'autre à l'écran (« Ouvrir le chat du plan »). */
  action?: { label: string; onPress: () => void } | null;
}

/** Bloc « Ce soir » de l'accueil (V7-Accueil) : l'en-tête qui mène au Quartier, une ligne de plan, un bouton au plus. */
export function TonightCard({ title, titleA11y, onTitle, row, action }: TonightCardProps) {
  return (
    <View style={styles.card}>
      <Pressable onPress={onTitle} accessibilityRole="link" accessibilityLabel={titleA11y} style={styles.head}>
        <Text variant="bodyBold" size={18} style={styles.title}>
          {title}
        </Text>
        <Glyph name="chevron" size={16} color={color.mute} />
      </Pressable>
      {row}
      {action ? <Button label={action.label} onPress={action.onPress} block /> : null}
    </View>
  );
}

const styles = themed(() => ({
  card: { backgroundColor: color.panel, borderRadius: radius.card, paddingHorizontal: 14, paddingVertical: 6, paddingBottom: 14, ...shadow.card },
  head: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  title: { flex: 1 },
}));
