import { Image } from 'expo-image';
import type { StyleProp, ImageStyle, ViewStyle } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { type IconName, iconImage } from '../assets/pets';
import { Objet } from './Objet';

export interface IconProps {
  name: IconName;
  /** Côté en points. Défaut 24. */
  size?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ImageStyle>;
}

/**
 * Objets réels qui remplacent les icônes 3D vernies (§9.16) : allumette = série, étoile = « pour toi », cadeau,
 * cœur, cotillon = fête, balle de tennis. Les icônes sans objet réel (éclair, gel, pièce) gardent leur image en
 * attendant le leur.
 */
export const ICON_OBJETS: Partial<Record<IconName, ObjetName>> = {
  flamme: 'allumette',
  etoiles: 'etoile',
  cadeau: 'cadeau',
  coeurs: 'coeur',
  confettis: 'cotillon',
  balle: 'tennis',
};

/** Icône de marque (série, cadeau, étoile…) : objet réel quand il existe. Décorative sauf si un libellé est fourni. */
export function Icon({ name, size = 24, accessibilityLabel, style }: IconProps) {
  const objet = ICON_OBJETS[name];
  if (objet) return <Objet name={objet} size={size} shadowed={size >= 28} accessibilityLabel={accessibilityLabel} style={style as StyleProp<ViewStyle>} />;
  return (
    <Image
      source={iconImage(name)}
      contentFit="contain"
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      style={[{ width: size, height: size }, style]}
    />
  );
}
