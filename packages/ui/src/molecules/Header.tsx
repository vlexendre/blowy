import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { IconButton, type IconButtonVariant } from '../atoms/IconButton';
import { Text } from '../atoms/Text';
import { layout } from '../lib/styles';
import { color, size, space, veil, themed } from '../theme';
import { useUiStrings } from '../lib/strings';

export interface HeaderProps {
  /** Affiche le bouton retour. */
  onBack?: () => void;
  /** Libellé lu du bouton retour. Défaut « Retour ». */
  backLabel?: string;
  /** Icône du bouton de gauche (`back` ou `close` pour une modale). */
  backGlyph?: 'back' | 'close';
  /** Style du bouton retour (« white » : le même disque blanc que les boutons de droite). */
  backVariant?: IconButtonVariant;
  title?: string;
  /** Corps du titre ; défaut 17 (15 pour « ton lien avec Léa »). */
  titleSize?: number;
  subtitle?: string;
  /** Contenu libre au centre-gauche (avatars + nom d'un lien), à la place du titre. */
  center?: ReactNode;
  /** Actions à droite. */
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Barre du haut : retour rond, titre, emplacement à droite. */
export function Header({ onBack, backLabel, backGlyph = 'back', backVariant, title, titleSize = 17, subtitle, center, right, style }: HeaderProps) {
  const uiStrings = useUiStrings();
  return (
    <View style={[layout.row, styles.base, style]}>
      {onBack ? <IconButton glyph={backGlyph} label={backLabel ?? uiStrings.back} onPress={onBack} size={backVariant ? undefined : 44} variant={backVariant} style={backVariant ? undefined : styles.back} /> : null}
      <View style={[layout.grow, styles.center]}>
        {center ?? (
          <>
            {title ? (
              <Text variant="bodyBold" size={titleSize} numberOfLines={1} accessibilityRole="header">
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text variant="small" muted numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </>
        )}
      </View>
      {right ? <View style={[layout.row, layout.gapSm]}>{right}</View> : null}
    </View>
  );
}

const styles = themed(() => ({
  base: { minHeight: 52, gap: space.md - 2, paddingVertical: space.xs },
  center: { justifyContent: 'center' },
  // Retour de « la nuit qui brille » : disque prune de 44 pt cerclé d'un filet.
  back: { backgroundColor: color.panel, borderWidth: size.border, borderColor: veil.line },
}));
