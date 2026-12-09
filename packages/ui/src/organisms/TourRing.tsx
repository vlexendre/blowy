import type { Outfit, Species } from '@blowy/domain';
import { useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { DressedPet } from '../atoms/DressedPet';
import { Glyph } from '../atoms/Glyph';
import { PetBadge } from '../atoms/PetBadge';
import { color, extra, petTint, themed } from '../theme';

export interface TourRingProps {
  /** Ton minimoa, au centre. */
  pet: { species: Species; outfit?: Outfit | null };
  /** Personnes à qui le plan a été montré (nombre réel). */
  shown: number;
  /** Les minimoas de qui a dit oui (réels, dans l'ordre d'arrivée). */
  joined: readonly { species: Species; outfit?: Outfit | null }[];
  accessibilityLabel: string;
}

const MAX = 14;

/**
 * La tournée (V7-Tournee) : ton minimoa au centre, un cercle par personne à qui il a montré le plan (14 au plus), les
 * oui en couleur avec une coche, les autres en pointillé, sans visage ni espèce (on ne sait rien d'eux).
 */
export function TourRing({ pet, shown, joined, accessibilityLabel }: TourRingProps) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const n = Math.min(MAX, Math.max(shown, joined.length));
  const size = Math.min(w, 340);
  const slot = 56;
  const r = size / 2 - slot / 2 - 4;
  // Les oui se répartissent sur le cercle (un sur ⌈n/k⌉), le reste en pointillé.
  const step = joined.length > 0 ? Math.max(1, Math.floor(n / joined.length)) : 1;
  const yesAt = new Map(joined.slice(0, n).map((p, i) => [(i * step) % Math.max(1, n), p]));
  return (
    <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={styles.root}>
      {size > 0 ? (
        <View style={{ width: size, height: size }}>
          {Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 - Math.PI / 2;
            const x = size / 2 + r * Math.cos(a) - slot / 2;
            const y = size / 2 + r * Math.sin(a) - slot / 2;
            const yes = yesAt.get(i);
            return (
              <View key={i} style={[styles.slot, { left: x, top: y, width: slot, height: slot }]}>
                {yes ? (
                  <>
                    <PetBadge species={yes.species} outfit={yes.outfit} size={slot} background={petTint[yes.species]} />
                    <View style={styles.check}>
                      <Glyph name="check" size={12} color={color.dark} />
                    </View>
                  </>
                ) : (
                  <Svg width={slot} height={slot}>
                    <Circle cx={slot / 2} cy={slot / 2} r={slot / 2 - 2} fill="none" stroke={extra.trait} strokeWidth={2} strokeDasharray="5 5" />
                  </Svg>
                )}
              </View>
            );
          })}
          <View style={[styles.center, { left: size / 2 - 70, top: size / 2 - 70 }]}>
            <DressedPet species={pet.species} outfit={pet.outfit} size={140} animated />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  root: { alignItems: 'center', alignSelf: 'stretch' },
  slot: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  check: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: color.night,
  },
  center: { position: 'absolute', width: 140, height: 140, alignItems: 'center', justifyContent: 'center' },
}));
