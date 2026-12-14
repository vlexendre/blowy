import { font, kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import type { StyleProp, TextProps as RNTextProps, TextStyle } from 'react-native';

import { Text } from './Text';

export type TypoWeight = 400 | 500 | 600 | 700 | 800 | 'display';

export interface TypoProps extends Pick<RNTextProps, 'numberOfLines' | 'accessibilityLabel' | 'accessibilityRole' | 'accessible' | 'adjustsFontSizeToFit' | 'accessibilityLiveRegion' | 'accessibilityElementsHidden' | 'importantForAccessibility'> {
  children?: ReactNode;
  /** Corps en points, tel que dans la maquette (plancher de 13 pt du kit, sauf `tab`). */
  size: number;
  /** Graisse d'Allo (400 à 800), ou `display` : Bricolage Grotesque 800, approche −0,02 em (titres des maquettes). */
  weight?: TypoWeight;
  color?: string;
  /** Interlignage en proportion du corps (`line-height` de la maquette). Défaut : 1,25 (1 pour un titre). */
  leading?: number;
  /** Capitales (`text-transform: uppercase`). */
  upper?: boolean;
  center?: boolean;
  /** Approche en em (étiquettes : 0,02). */
  tracking?: number;
  /** Libellé d'onglet (11 pt permis). */
  tab?: boolean;
  style?: StyleProp<TextStyle>;
}

const FAMILY: Record<Exclude<TypoWeight, 'display'>, string> = {
  400: font.body,
  500: font.medium,
  600: font.bodyBold,
  700: 'Allo_700Bold',
  800: 'Allo_800ExtraBold',
};

/**
 * Texte au point près d'une maquette W-* : corps, graisse, interlignage et couleur pris tels quels (pas de mise à
 * l'échelle des titres). Les titres (`weight="display"`) sont en Bricolage Grotesque 800 ; le reste en Allo.
 */
export function Typo({ children, size, weight = 400, color = kit.blanc, leading, upper, center, tracking, tab, style, ...rest }: TypoProps) {
  const display = weight === 'display';
  const lh = leading ?? (display ? 1 : 1.25);
  const px = tab ? size : Math.max(13, size);
  return (
    <Text
      {...rest}
      variant={display ? 'h1' : 'body'}
      size={px}
      exact
      tabLabel={tab}
      color={color}
      center={center}
      style={[
        {
          fontFamily: display ? font.display : FAMILY[weight],
          fontSize: px,
          lineHeight: Math.round(px * lh),
          letterSpacing: display ? -0.02 * px : tracking !== undefined ? tracking * px : 0,
          textTransform: upper ? 'uppercase' : 'none',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
