import type { Outfit, Species } from '@blowy/domain';
import { View } from 'react-native';

import { BODY_BOUNDS } from '../assets/bounds';
import { type BodyPose, bodyPoseFor, type PetPose } from '../assets/pets';
import { DressedPet } from './DressedPet';

/**
 * Comment les maquettes W-* recadrent leurs images (largeur, hauteur, puis boîte visible x0, y0, x1, y1) : le minimoa
 * en pied de chaque espèce, la réaction (mange, joue, dort, triste, étonné) et le minimoa habillé.
 */
const CROPS = {
  nino: [660, 850, 20, 26, 660, 819],
  suzie: [646, 850, 0, 29, 646, 815],
  gaston: [650, 770, 0, 38, 650, 741],
  pia: [660, 770, 0, 45, 638, 734],
  reaction: [433, 434, 52, 8, 341, 399],
  dressed: [335, 486, 22, 21, 311, 436],
} as const;
export type FigureCrop = keyof typeof CROPS;

export interface FigureProps {
  species: Species;
  outfit?: Outfit | null;
  pose?: PetPose | BodyPose;
  /** Boîte de l'image dans la maquette (`width`, `height`, `object-fit: contain`). */
  w: number;
  h: number;
  /** Recadrage de l'image de la maquette ; défaut : celui de l'espèce. */
  crop?: FigureCrop;
  /** Inclinaison (degrés). */
  rotate?: number;
  opacity?: number;
  animated?: boolean;
  flat?: boolean;
  accessibilityLabel?: string;
}

/**
 * Le minimoa à la place exacte de son image dans une maquette W-* : même hauteur visible, même ligne de pieds, même
 * centre. La toile 900 × 1000 de l'app est mise à l'échelle d'après la boîte visible de la pose (`BODY_BOUNDS`).
 */
export function Figure({ species, outfit, pose = 'neutre', w, h, crop, rotate, opacity, animated, flat, accessibilityLabel }: FigureProps) {
  const [iw, ih, bx0, by0, bx1, by1] = CROPS[crop ?? species];
  const k = Math.min(w / iw, h / ih);
  const ox = (w - iw * k) / 2;
  const oy = (h - ih * k) / 2;
  const targetH = (by1 - by0) * k;
  const bottom = oy + by1 * k;
  const cx = ox + ((bx0 + bx1) / 2) * k;
  const [ax0, ay0, ax1, ay1] = BODY_BOUNDS[species][bodyPoseFor(pose)];
  const s = targetH / (ay1 - ay0);
  const size = 900 * s;
  return (
    <View
      accessible={!!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      pointerEvents="none"
      style={{ width: w, height: h, opacity, transform: rotate ? [{ rotate: `${rotate}deg` }] : undefined }}
    >
      <DressedPet
        species={species}
        outfit={outfit}
        pose={pose}
        size={size}
        animated={animated}
        flat={flat}
        style={{ position: 'absolute', left: cx - ((ax0 + ax1) / 2) * s, top: bottom - ay1 * s }}
      />
    </View>
  );
}
