import { View } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { color, radius, themed } from '../theme';

export interface PlanHeadingProps {
  title: string;
  /** Une ligne d'info : « Ce soir · 20 h · Un bar » (le nom du lieu une fois confirmé). */
  info: string;
  /** Puce « Ton plan » au-dessus du titre. */
  badge?: string | null;
}

/** En-tête d'une fiche de plan : la puce, le titre (Allo, deux lignes au plus, trois en grande taille), l'info. */
export function PlanHeading({ title, info, badge }: PlanHeadingProps) {
  return (
    <View style={styles.root}>
      {badge ? (
        <View style={styles.badge}>
          <Text variant="bodyBold" size={14} color={color.dark}>
            {badge}
          </Text>
        </View>
      ) : null}
      <Title text={title} variant="h1" accessibilityLabel={title} />
      <View style={styles.info}>
        <Glyph name="clock" size={20} color={color.mute} />
        <Text variant="bodyBold" size={16} style={styles.infoText}>
          {info}
        </Text>
      </View>
    </View>
  );
}

const styles = themed(() => ({
  root: { gap: 12 },
  badge: { alignSelf: 'flex-start', backgroundColor: color.accent, borderRadius: radius.chip, paddingHorizontal: 12, paddingVertical: 6 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { flex: 1 },
}));
