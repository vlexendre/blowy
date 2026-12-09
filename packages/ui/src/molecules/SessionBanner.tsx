import { StyleSheet, View } from 'react-native';

import { Text } from '../atoms/Text';
import { extra, radius, shadow, space, themed } from '../theme';

export interface SessionBannerProps {
  /** Ce que dure la séance (« Séance du jour · 5 questions · 2 min »). */
  kicker: string;
  /** Le titre réel de l'univers du jour, en titre (« Ta façon de vivre »). */
  title: string;
  /** Ce qu'il y a au bout (« À la fin : ta personne du jour »). */
  note: string;
}

/**
 * Le bandeau de la séance du jour (V6-GAccueil `.bandeau`) : carte blanche, titre à l'encre, lignes secondaires. Il annonce, il ne se touche pas : la seule action est l'étape du jour, sur le chemin.
 * VoiceOver : trois éléments dans l'ordre, le titre de l'univers garde son rôle d'en-tête (rotor « En-têtes »).
 */
export function SessionBanner({ kicker, title, note }: SessionBannerProps) {
  return (
    <View style={styles.card}>
      <Text variant="bodyBold" size={15} muted>
        {kicker}
      </Text>
      <Text variant="h2" size={30} style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text size={15} muted>
        {note}
      </Text>
    </View>
  );
}

const styles = themed(() => ({
  // Carte blanche à ombre douce (§9.13) : le seul aplat d'encre de l'accueil reste l'étape du jour.
  card: {
    borderRadius: radius.card,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: extra.relief.unit,
    ...shadow.card,
  },
  // `.titre` : 22 pt rendus (taille de maquette 30 × 0,74).
  title: { marginVertical: space.xs },
}));
