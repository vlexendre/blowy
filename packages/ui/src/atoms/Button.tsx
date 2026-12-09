import { isValidElement, type ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { InkProvider } from '../lib/ink';
import { useInsetRadius } from '../lib/inset';
import { layout } from '../lib/styles';
import { color, opacity, radius, size as sizes, space, veil, live } from '../theme';
import { Glyph, type GlyphName } from './Glyph';
import { Loader } from './Loader';
import { Pressable } from './Pressable';
import { Text } from './Text';

export type ButtonVariant = 'accent' | 'white' | 'scene' | 'onScene' | 'dark' | 'ghost' | 'glass' | 'danger' | 'link' | 'accentLink' | 'off';
/** `chip` : pilule de 40 pt au libellé de puce (12 pt), comme « au hasard » dans un champ. */
export type ButtonSize = 'chip' | 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Pictogramme ou élément à gauche du libellé. */
  icon?: GlyphName | ReactNode;
  /** Pictogramme à droite (ex. `arrow`). */
  iconRight?: GlyphName;
  /** Élément libre à droite du libellé (puce « + » de Minimoa+). */
  trailing?: ReactNode;
  /** Corps du libellé ; défaut 17 (14 en `sm`). */
  labelSize?: number;
  /** Complément estompé après le libellé (« (une seule fois) »). */
  hint?: string;
  /** Seconde ligne, plus petite, sous le libellé (prix de l'offre de Minimoa+) : le bouton grandit d'autant. */
  subLabel?: string | null;
  loading?: boolean;
  disabled?: boolean;
  /** Pleine largeur ; défaut : vrai sauf en `sm`. */
  block?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * `accent` : bouton principal, encre pleine (blanc en sombre), un seul par écran. `white` (ancien bouton clair des
 * panneaux devenus cartes) : le même. `scene` : blanc à l'encre des scènes, posé sur la scène colorée d'un minimoa
 * (identique dans les deux modes). `dark`, `ghost`, `glass` : secondaires sur la surface. `danger` : rouge, texte
 * blanc. `link` : texte seul.
 */
const VARIANTS: Record<ButtonVariant, { bg: string; ink: string; border?: string }> = live(() => ({
  accent: { bg: color.accent, ink: color.dark },
  white: { bg: color.accent, ink: color.dark },
  scene: { bg: color.pure, ink: color.scene },
  /** Encre des scènes, texte blanc : posé sur la scène d'un minimoa (« Garde-robe », « Le réveiller »), le même dans les deux modes. */
  onScene: { bg: color.scene, ink: color.pure },
  /** Bouton principal pas encore actif (rien de choisi) : surface, texte secondaire, filet. */
  off: { bg: color.card, ink: color.mute, border: veil.line },
  dark: { bg: color.card, ink: color.white },
  ghost: { bg: color.card, ink: color.white },
  glass: { bg: color.card, ink: color.white },
  danger: { bg: color.danger, ink: color.pure },
  /** Texte seul, gris (« pas cette fois » sous un bouton principal). */
  link: { bg: 'transparent', ink: color.mute },
  /** Lien d'accent, aligné à gauche (« Voir les visages »). */
  accentLink: { bg: 'transparent', ink: color.link },
}));

const isGlyph = (v: unknown): v is GlyphName => typeof v === 'string';

/** Bouton des maquettes (§9.15 : rayon 14 hors carte ; dans une carte, passer `style={{ borderRadius: inner(…) }}`). */
export function Button({ label, onPress, variant = 'accent', size = 'lg', icon, iconRight, trailing, labelSize, hint, subLabel, loading, disabled, block, accessibilityLabel, accessibilityHint, style }: ButtonProps) {
  const v = VARIANTS[variant];
  // Dans une carte : rayon de la carte moins sa marge (arrondis concentriques).
  const nested = useInsetRadius();
  const small = size === 'sm' || size === 'chip';
  const h = sizes.button[size === 'chip' ? 'sm' : size];
  const full = block ?? !small;
  const fontSize = labelSize ?? (size === 'chip' ? 12 : small ? 14 : 17);
  const off = disabled || loading;
  const glyphSize = small ? 14 : 18;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityLabel={accessibilityLabel ?? [label, hint, subLabel].filter(Boolean).join(' ')}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      hitSlop={h < sizes.touch ? (sizes.touch - h) / 2 : undefined}
      style={[
        styles.base,
        nested !== null ? { borderRadius: nested } : null,
        subLabel ? { minHeight: h + 10, paddingVertical: 6 } : { height: h },
        { backgroundColor: v.bg, paddingHorizontal: size === 'chip' ? space.md + 2 : size === 'sm' ? space.lg : space.xl - 2 },
        v.border ? { borderWidth: sizes.border, borderColor: v.border } : null,
        variant === 'accentLink' ? styles.start : full ? styles.block : styles.inline,
        // « Pas encore actif » (`off`) dit déjà son état par ses couleurs, lisibles (≥ 4,5:1) : pas d'opacité en plus.
        disabled && !loading && variant !== 'off' ? styles.disabled : null,
        style,
      ]}
    >
      <InkProvider value={v.ink}>
        {/* En cours : le libellé garde sa place (le bouton ne change pas de taille), les boules rebondissent dessus. */}
        <View style={[layout.row, styles.content, loading ? styles.hidden : null]}>
          {isGlyph(icon) ? <Glyph name={icon} size={glyphSize} /> : isValidElement(icon) ? icon : null}
          <Text variant="bodyHeavy" size={fontSize} numberOfLines={1}>
            {label}
            {hint ? <Text variant="body" size={fontSize} dim>{`  ${hint}`}</Text> : null}
          </Text>
          {iconRight ? <Glyph name={iconRight} size={glyphSize} /> : null}
          {trailing}
        </View>
        {subLabel ? (
          <Text variant="bodyBold" size={Math.max(13, fontSize - 3)} numberOfLines={1} style={[styles.subLabel, loading ? styles.hidden : null]}>
            {subLabel}
          </Text>
        ) : null}
        {loading ? (
          <View pointerEvents="none" style={styles.loader}>
            <Loader color={v.ink} size={small ? 6 : 8} />
          </View>
        ) : null}
      </InkProvider>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.button, alignItems: 'center', justifyContent: 'center' },
  block: { alignSelf: 'stretch' },
  inline: { alignSelf: 'flex-start' },
  start: { alignSelf: 'flex-start', paddingHorizontal: 0, minHeight: 44 },
  content: { gap: space.sm + 2 },
  disabled: { opacity: opacity.disabled },
  hidden: { opacity: 0 },
  subLabel: { marginTop: 1 },
  loader: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
