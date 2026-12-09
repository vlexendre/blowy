import { StyleSheet, View } from 'react-native';

import { Objet } from '../atoms/Objet';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import type { TitleContent } from '../types';

export interface StreakHeadlineProps {
  /** « 12 JOURS D'AFFILÉE », la fin à l'accent (segment avec `color`). */
  title: TitleContent;
  /** « Une réponse par jour suffit. » */
  line?: string;
  /** Pas encore fait aujourd'hui : l'allumette est un peu plus pâle. */
  low?: boolean;
  accessibilityLabel?: string;
}

/** La série en grand (V6-GSerie) : l'allumette (objet réel de la série, §9.16) qui flotte, le nombre de jours, une ligne. */
export function StreakHeadline({ title, line, low, accessibilityLabel }: StreakHeadlineProps) {
  return (
    <View style={styles.root} accessible accessibilityLabel={accessibilityLabel}>
      <View style={low ? styles.low : null}>
        <Objet name="allumette" size={104} float />
      </View>
      <Title text={title} size={44} center style={styles.title} />
      {line ? (
        <Text size={15} muted center style={styles.line}>
          {line}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center' },
  low: { opacity: 0.75 },
  title: { marginTop: 2 },
  line: { marginTop: 6, maxWidth: 300 },
});
