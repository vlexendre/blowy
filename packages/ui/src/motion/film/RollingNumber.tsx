import { kit } from '@blowy/tokens';
import { View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Typo, type TypoWeight } from '../../atoms/Typo';
import { digitPosition, shownCount } from '../../lib/count';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;

export interface RollingNumberProps {
  /** Valeur animée (pilotée par l'horloge de l'écran). */
  n: SharedValue<number>;
  /** Départ et arrivée : le nombre écrit ne sort jamais de cet intervalle. */
  from: number;
  to: number;
  size: number;
  weight?: TypoWeight;
  color?: string;
  /** Lu par VoiceOver (la valeur d'arrivée). */
  accessibilityLabel: string;
}

function Column({ n, from, to, place, line, size, weight, color }: { n: SharedValue<number>; from: number; to: number; place: number; line: number; size: number; weight: TypoWeight; color: string }) {
  const roll = useAnimatedStyle(() => {
    const v = shownCount(n.value, from, to);
    const lead = place > 1 && v < place - 0.5 ? Math.max(0, 1 - (place - 0.5 - v) / (place * 0.25)) : 1;
    return { opacity: lead, transform: [{ translateY: -digitPosition(v, place) * line }] };
  });
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.View style={roll}>
        {DIGITS.map((d, i) => (
          <View key={i} style={{ height: line, justifyContent: 'center' }}>
            <Typo size={size} weight={weight} color={color} tab center style={{ lineHeight: line }}>
              {d}
            </Typo>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

/**
 * Compteur roulant (étoiles, « nette à N % ») piloté par une valeur animée : chaque chiffre roule comme un compteur
 * mécanique, la largeur ne bouge pas. Même principe que `CountUp`, au gabarit des maquettes W-* (`Typo`), pour l'horloge
 * unique du film des étoiles.
 */
export function RollingNumber({ n, from, to, size, weight = 700, color = kit.blanc, accessibilityLabel }: RollingNumberProps) {
  const top = Math.max(Math.abs(Math.round(from)), Math.abs(Math.round(to)));
  const digits = Math.max(1, String(top).length);
  const places = Array.from({ length: digits }, (_, i) => 10 ** (digits - 1 - i));
  const line = Math.round(size * 1.2);
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={accessibilityLabel} style={{ flexDirection: 'row' }}>
      <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {places.map((p) => (
          <Column key={p} n={n} from={Math.round(from)} to={Math.round(to)} place={p} line={line} size={size} weight={weight} color={color} />
        ))}
      </View>
    </View>
  );
}
