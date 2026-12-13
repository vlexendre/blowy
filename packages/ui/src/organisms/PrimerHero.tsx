import type { Species } from '@blowy/domain';
import { View } from 'react-native';

import type { PetPose } from '../assets/pets';
import type { VerreName } from '../assets/verre';
import { Halo } from '../atoms/Halo';
import { PetImage } from '../atoms/PetImage';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { Verre } from '../atoms/Verre';
import { PopIn } from '../motion/PopIn';
import { color, space, speciesHalo, themed } from '../theme';

export interface PrimerHeroProps {
  /** Le minimoa dont le halo éclaire la scène (et qui s'y montre sans `objet`). */
  species: Species;
  /** Objet de verre au centre (le repère pour la position) ; sans lui, le minimoa dans la pose `pose`. */
  objet?: VerreName;
  pose?: PetPose;
  title: string;
  text: string;
  accessibilityLabel?: string;
}

/**
 * Avant une demande d'autorisation (W-A6, W-A7) : un objet de verre ou le minimoa dans son halo, un titre en capitales
 * centré, une phrase qui dit à quoi ça sert et ses limites. L'écran ne porte qu'un bouton, « Continuer » (règle 5.1.1).
 */
export function PrimerHero({ species, objet, pose = 'surpris', title, text, accessibilityLabel }: PrimerHeroProps) {
  return (
    <View style={styles.root}>
      <View style={styles.hero} accessible={!!accessibilityLabel} accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        <Halo color={speciesHalo[species]} cy={0.5} r={0.5} strength={0.45} />
        <PopIn>{objet ? <Verre name={objet} size={150} float /> : <PetImage species={species} mood={pose} size={180} animation="bob" />}</PopIn>
      </View>
      <Title text={title} size={52} center />
      <Text size={16} center color={color.mute} style={styles.text}>
        {text}
      </Text>
    </View>
  );
}

const styles = themed(() => ({
  root: { gap: space.md, paddingTop: space.lg },
  hero: { height: 230, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  text: { lineHeight: 22, paddingHorizontal: space.sm },
}));
