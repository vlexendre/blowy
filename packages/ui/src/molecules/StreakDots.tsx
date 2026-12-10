import { View } from 'react-native';

import { Objet } from '../atoms/Objet';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, extra, size, themed } from '../theme';

export interface StreakDotsProps {
  /** Jours d'affilée. */
  count: number;
  /** La semaine, lundi → dimanche : séance faite ou non. */
  week: readonly boolean[];
  /** Aujourd'hui dans la semaine (0 = lundi). */
  today: number;
  /** « 12 jours d’affilée, 3 séances cette semaine ». */
  accessibilityLabel: string;
  /** « Voir la série » (lu après le libellé). */
  accessibilityHint?: string;
  /** Ouvre la feuille de la série. */
  onPress?: () => void;
}

/**
 * Série compacte (passe « chaleur ») : l'allumette, le nombre, sept points (fait : encre pleine ; aujourd'hui : anneau
 * d'accent ; à venir ou manqué : surface). Une forme par état, jamais une perte affichée. Cible de 44 pt.
 */
export function StreakDots({ count, week, today, accessibilityLabel, accessibilityHint, onPress }: StreakDotsProps) {
  const body = (
    <View style={styles.row}>
      <Objet name="allumette" size={22} shadowed={false} />
      <Text variant="bodyBold" size={17}>
        {count}
      </Text>
      <View style={styles.dots}>
        {week.map((done, i) => (
          <View key={i} style={[styles.dot, done ? styles.done : i === today ? styles.today : styles.rest]} />
        ))}
      </View>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} scaleTo={0.96} style={styles.target}>
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.target}>
      {body}
    </View>
  );
}

const DOT = 8;
const styles = themed(() => ({
  target: { minHeight: size.touch, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dots: { flexDirection: 'row', gap: 4, marginLeft: 2 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  done: { backgroundColor: color.white },
  today: { borderWidth: 2, borderColor: color.link },
  // À venir ou sans séance : anneau fin (forme, pas seulement la teinte).
  rest: { borderWidth: 1.5, borderColor: extra.trait },
}));
