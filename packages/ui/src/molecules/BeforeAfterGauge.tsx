import { kit } from '@blowy/tokens';
import { View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Typo } from '../atoms/Typo';

export interface BeforeAfterGaugeProps {
  /** « Calme ou dehors ». */
  label: string;
  /** « plus net », qui apparaît à l'arrivée. */
  sharperLabel: string;
  /** Confiance avant et après (0 à 100). */
  before: number;
  after: number;
  /** Avancement du remplissage (0 → 1), piloté par l'horloge de l'écran. */
  progress: SharedValue<number>;
  /** Claque de « plus net » à son arrivée (0 au repos), pilotée par l'horloge de l'écran. */
  hit?: SharedValue<number>;
  accessibilityLabel: string;
}

/**
 * Jauge avant / après (W-B5b) : l'ancienne valeur en jaune sombre, la nouvelle en jaune qui se remplit de l'une à
 * l'autre ; « plus net » apparaît quand elle arrive.
 */
export function BeforeAfterGauge({ label, sharperLabel, before, after, progress, hit, accessibilityLabel }: BeforeAfterGaugeProps) {
  const fill = useAnimatedStyle(() => ({ width: `${before + (after - before) * progress.value}%` }));
  const tag = useAnimatedStyle(() => {
    const k = hit ? hit.value : 0;
    return { opacity: progress.value >= 0.98 ? 1 : 0, transform: [{ scale: progress.value >= 0.98 ? 1 + 0.45 * k : 0.9 }, { rotate: `${-6 * k}deg` }] };
  });
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Typo size={14} weight={700}>
          {label}
        </Typo>
        <Animated.View style={tag}>
          <Typo size={14} weight={700} color={kit.jaune}>
            {sharperLabel}
          </Typo>
        </Animated.View>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: kit.surface, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4, backgroundColor: kit.jaune }, fill]} />
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${before}%`, borderRadius: 4, backgroundColor: kit.jauneSombre }} />
      </View>
    </View>
  );
}
