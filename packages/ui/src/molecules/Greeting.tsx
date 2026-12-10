import { View } from 'react-native';

import { Text } from '../atoms/Text';
import { themed } from '../theme';

/** Salut sobre en tête d'écran (« Bonjour, Alex »), et la ligne de Nino quand l'écran en a une. */
export function Greeting({ text, line }: { text: string; line?: string | null }) {
  return (
    <View style={styles.root}>
      <Text variant="bodyBold" size={22} accessibilityRole="header">
        {text}
      </Text>
      {line ? (
        <Text size={17} muted>
          {line}
        </Text>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({ root: { gap: 2 } }));
