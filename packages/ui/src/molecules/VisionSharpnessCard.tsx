import { kit } from '@blowy/tokens';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Typo } from '../atoms/Typo';
import { springs, useAnimatedNumber, useReducedMotion } from '../lib/motion';
import { RollingNumber } from '../motion/film/RollingNumber';

export interface SharpnessAxis {
  key: string;
  /** « Famille », « Ailleurs »… */
  label: string;
  /** Confiance de l'axe (0 à 100). */
  value: number;
  /** L'axe que la dernière réponse a touché : libellé en jaune. */
  active?: boolean;
}

export interface VisionSharpnessCardProps {
  /** « Ta vision se précise ». */
  title: string;
  /** « nette à », puis le nombre, puis « % ». */
  sharpPrefix: string;
  sharpSuffix: string;
  /** Netteté (moyenne arrondie des cinq confiances). */
  sharpness: number;
  axes: readonly SharpnessAxis[];
  accessibilityLabel: string;
}

function MiniGauge({ axis }: { axis: SharpnessAxis }) {
  const reduced = useReducedMotion();
  const w = useSharedValue(axis.value);
  useEffect(() => {
    w.value = reduced ? axis.value : withSpring(axis.value, springs.pop);
  }, [axis.value, reduced, w]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(100, w.value))}%` }));
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: kit.surface, overflow: 'hidden' }}>
        <Animated.View style={[{ height: '100%', borderRadius: 3, backgroundColor: kit.jaune }, fill]} />
      </View>
      <Typo size={13} weight={axis.active ? 700 : 500} color={axis.active ? kit.jaune : kit.texte2} center numberOfLines={1} adjustsFontSizeToFit>
        {axis.label}
      </Typo>
    </View>
  );
}

/**
 * « Ta vision se précise » (W-A3) : la netteté qui roule jusqu'à sa nouvelle valeur et cinq mini-jauges, une par axe ;
 * à chaque réponse, la jauge de l'axe touché se remplit (ressort) et son libellé passe en jaune. Les valeurs sont les
 * confiances du calcul de la vision.
 */
export function VisionSharpnessCard({ title, sharpPrefix, sharpSuffix, sharpness, axes, accessibilityLabel }: VisionSharpnessCardProps) {
  const prev = useRef(sharpness);
  const from = prev.current;
  useEffect(() => {
    prev.current = sharpness;
  }, [sharpness]);
  const n = useAnimatedNumber(sharpness, { duration: 520, from });
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={{ paddingVertical: 14, paddingHorizontal: 16, backgroundColor: kit.carte, borderWidth: 1, borderColor: kit.filetCarte, borderRadius: 28 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Typo size={15} weight={700}>
          {title}
        </Typo>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Typo size={15} weight={700} color={kit.jaune}>
            {sharpPrefix}
          </Typo>
          <RollingNumber n={n} from={from} to={sharpness} size={15} weight={700} color={kit.jaune} accessibilityLabel={`${sharpness}`} />
          <Typo size={15} weight={700} color={kit.jaune}>
            {sharpSuffix}
          </Typo>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {axes.map((a) => (
          <MiniGauge key={a.key} axis={a} />
        ))}
      </View>
    </View>
  );
}
