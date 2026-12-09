import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Avatar } from '../atoms/Avatar';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { themed } from '../theme';

export interface MeHeadProps {
  /** Ta photo (nette pour toi). */
  uri: string | null;
  name: string;
  /** Salut sobre (« Bonjour, Alex ») à la place du prénom en capitales (passe « chaleur »). */
  greeting?: string;
  /** Roue des réglages. */
  right?: ReactNode;
}

/** Tête de Moi (V7-Moi) : photo 56 pt, prénom en capitales, roue à droite. Pas de puce « Vérifié ». */
export function MeHead({ uri, name, greeting, right }: MeHeadProps) {
  return (
    <View style={styles.row}>
      <Avatar uri={uri} name={name} face="clear" size={56} />
      <View style={styles.grow}>
        {greeting ? (
          <Text variant="bodyBold" size={22} accessibilityRole="header">
            {greeting}
          </Text>
        ) : (
          <Title text={name.toUpperCase()} size={28} numberOfLines={2} />
        )}
      </View>
      {right}
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  grow: { flex: 1 },
}));
