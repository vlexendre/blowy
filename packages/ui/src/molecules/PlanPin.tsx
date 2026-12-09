import { View } from 'react-native';

import { Objet } from '../atoms/Objet';
import { PetBadge } from '../atoms/PetBadge';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, petTint, radius, shadow, themed } from '../theme';
import type { PetLook } from '../types';

export interface PlanPinProps {
  title: string;
  /** Une ligne, deux faits au plus (« 20 h · Un bar »). */
  info: string;
  /** Minimoa de qui pose (médaillon en haut à gauche). */
  hostPet: PetLook;
  /** Mis en avant par le minimoa : étoile (« pour toi »). */
  featured?: boolean;
  selected?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  /** Largeur maximale (le titre se coupe sur une ligne au-delà : il est lu en entier par VoiceOver). Défaut 168. */
  maxWidth?: number;
}

/**
 * Épingle d'un plan sur la carte du Quartier : une étiquette pleine (titre sur deux lignes au plus, une ligne d'info),
 * le minimoa de qui pose en médaillon. Droite, jamais penchée (§9.5). L'épingle est posée sur un point décalé par le
 * serveur, jamais sur le lieu.
 */
export function PlanPin({ title, info, hostPet, featured = false, selected = false, onPress, accessibilityLabel, maxWidth = 168 }: PlanPinProps) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel} accessibilityState={{ selected }} style={[styles.wrap, { maxWidth }]}>
      <View style={[styles.ring, selected && styles.ringOn]}>
        <View style={styles.card}>
          <Text variant="bodyBold" size={14} color={color.dark} numberOfLines={2}>
            {title}
          </Text>
          <Text size={13} color={color.dark} numberOfLines={1} style={styles.info}>
            {info}
          </Text>
        </View>
      </View>
      <View style={styles.medal}>
        <PetBadge species={hostPet.species} outfit={hostPet.outfit} size={22} background={petTint[hostPet.species]} />
      </View>
      {featured ? <Objet name="etoile" size={22} style={styles.star} /> : null}
    </Pressable>
  );
}

const styles = themed(() => ({
  wrap: { paddingTop: 8, paddingLeft: 8, paddingRight: 8 },
  ring: { borderRadius: radius.chip + 5, padding: 3, borderWidth: 0 },
  ringOn: { borderWidth: 2, borderColor: color.link, padding: 1 },
  card: { borderRadius: radius.chip + 2, backgroundColor: color.accent, paddingVertical: 6, paddingHorizontal: 10, ...shadow.soft },
  info: { marginTop: 1, opacity: 0.85 },
  medal: { position: 'absolute', left: 0, top: 0, borderRadius: 999, padding: 2, backgroundColor: color.panel },
  star: { position: 'absolute', right: -2, top: -2 },
}));
