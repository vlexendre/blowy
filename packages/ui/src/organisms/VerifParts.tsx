import type { Outfit, Species } from '@blowy/domain';
import { type ReactNode } from 'react';
import { Image, View } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Objet } from '../atoms/Objet';
import { PetBadge } from '../atoms/PetBadge';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { Avatar } from '../atoms/Avatar';
import { color, petTint, theme, themed } from '../theme';

export interface VerifCompareProps {
  pet: { species: Species; outfit?: Outfit | null };
  /** La photo prise (après la prise de vue) ; avant : l'appareil photo. */
  photoUri?: string | null;
  /**
   * La même photo, floutée ici pour l'exemple seulement (ta propre photo, que tu vois déjà nette) ; absente : un visage
   * fictif déjà flouté. Les autres ne reçoivent jamais que la vignette floue faite par le serveur.
   */
  blurUri?: string | null;
  leftLabel: string;
  rightLabel: string;
  accessibilityLabel: string;
}

/** V7-Verif : ta photo → ce que les autres voient avant la confirmation (floue, ton minimoa en médaillon). */
export function VerifCompare({ pet, photoUri, blurUri, leftLabel, rightLabel, accessibilityLabel }: VerifCompareProps) {
  return (
    <View style={styles.compare} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View style={styles.side}>
        {photoUri ? <Avatar size={72} uri={photoUri} face="clear" /> : <View style={styles.disc}><Objet name="appareil" size={48} /></View>}
        <Text size={14} muted center>
          {leftLabel}
        </Text>
      </View>
      <Glyph name="arrow" size={22} color={color.mute} />
      <View style={styles.side}>
        <View style={[styles.disc, styles.blur]}>
          <View style={styles.face}>
            <Image source={blurUri ? { uri: blurUri } : EXAMPLE_BLURRED} blurRadius={blurUri ? 18 : 0} style={styles.faceImg} accessibilityIgnoresInvertColors />
          </View>
          <View style={styles.medal}>
            <PetBadge species={pet.species} outfit={pet.outfit} size={30} background={petTint[pet.species]} />
          </View>
        </View>
        <Text size={14} muted center>
          {rightLabel}
        </Text>
      </View>
    </View>
  );
}

export interface CameraOvalProps {
  /** L'aperçu de la caméra (frontale), ou la photo prise. */
  children: ReactNode;
  /** Déclencheur (disque plein, 72 pt) ; absent : rien à déclencher. */
  onShutter?: () => void;
  shutterLabel: string;
  busy?: boolean;
}

/** Prise de vue (V7-Verif `selfie`) : l'aperçu dans un ovale cerclé d'encre, le déclencheur en bas. */
export function CameraOval({ children, onShutter, shutterLabel, busy }: CameraOvalProps) {
  return (
    <View style={styles.cam}>
      <View style={styles.oval}>{children}</View>
      {onShutter ? (
        <Pressable onPress={onShutter} disabled={busy} accessibilityLabel={shutterLabel} style={[styles.shutter, busy && styles.busy]}>
          <View />
        </Pressable>
      ) : null}
    </View>
  );
}

const DISC = 72;
/** Visage fictif (portrait généré), déjà flouté dans le fichier : aucune image nette n'est livrée. */
const EXAMPLE_BLURRED = require('../../assets/misc/visage_flou.jpg') as number;
const styles = themed(() => ({
  compare: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  side: { alignItems: 'center', gap: 6, width: 140 },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color.card },
  blur: { backgroundColor: theme.disqueFlou },
  face: { width: DISC, height: DISC, borderRadius: DISC / 2, overflow: 'hidden' },
  faceImg: { width: DISC, height: DISC },
  medal: { position: 'absolute', right: -4, bottom: -4, borderRadius: 999, padding: 2, backgroundColor: color.night },
  cam: { alignItems: 'center', gap: 28 },
  oval: { width: 232, height: 300, borderRadius: 150, overflow: 'hidden', borderWidth: 4, borderColor: color.accent, backgroundColor: color.card },
  shutter: { width: 72, height: 72, borderRadius: 36, backgroundColor: color.accent, borderWidth: 4, borderColor: color.panel },
  busy: { opacity: 0.5 },
}));
