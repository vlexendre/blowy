import { type ComponentRef, type ReactNode, type Ref, useState } from 'react';
import { type StyleProp, StyleSheet, TextInput, type TextInputProps, View, type ViewStyle } from 'react-native';

import { layout } from '../lib/styles';
import { color, radius, size, space, type, veil, themed } from '../theme';
import { FocusRing } from './FocusRing';
import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  /** Petit libellé en capitales au-dessus du champ. */
  label?: string;
  /** Aide sous le champ. */
  hint?: string;
  /** Message d'erreur : remplace l'aide, bordure rouge. */
  error?: string | null;
  /** Élément à droite dans le champ (bouton « au hasard », compteur…). */
  right?: ReactNode;
  /** Grand texte gras (nom du pet). */
  large?: boolean;
  /** Libellé dans la case, au-dessus de la valeur (`.fld` de V6-Profil : 17 pt gras sur fond `card`). */
  inset?: boolean;
  /** Très grand champ centré, sans cadre, souligné (une seule question à l'écran : son prénom, sa date). */
  hero?: boolean;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** Champ de saisie : une pilule prune (un champ de plusieurs lignes garde un rayon de tuile). */
export function TextField({ label, hint, error, right, large, inset, hero, style, onFocus, onBlur, editable = true, accessibilityLabel, ref, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  // Au focus, la bordure jaune arrive en fondu par-dessus (`FocusRing`) : le champ « s'allume ».
  const border = error ? color.danger : inset ? veil.glass : veil.glassStrong;
  const lit = focused && !error && editable;
  // Plusieurs lignes : une pilule deviendrait un ovale, le champ prend le rayon d'une tuile.
  const shape = rest.multiline ? styles.multiline : null;
  const ring = rest.multiline ? radius.tile : radius.field;
  const input = (
    <TextInput
      ref={ref}
      {...rest}
      editable={editable}
      accessibilityLabel={accessibilityLabel ?? label}
      placeholderTextColor={color.mute}
      selectionColor={color.accent}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[inset ? styles.insetInput : hero ? styles.hero : large ? styles.large : type.body, styles.input, inset && styles.insetPad, hero && styles.heroPad]}
    />
  );
  const note = error ? (
    <Text variant="small" color={color.danger} accessibilityLiveRegion="polite" style={styles.hint}>
      {error}
    </Text>
  ) : hint ? (
    <Text variant="small" muted style={[styles.hint, inset && styles.insetHint]}>
      {hint}
    </Text>
  ) : null;
  if (hero) {
    return (
      <View style={style}>
        {input}
        <View style={[styles.underline, { backgroundColor: error ? color.danger : lit ? color.accent : veil.track }]} />
        {error ? (
          <Text variant="small" center color={color.danger} accessibilityLiveRegion="polite" style={styles.hint}>
            {error}
          </Text>
        ) : hint ? (
          <Text variant="small" center muted style={styles.hint}>
            {hint}
          </Text>
        ) : null}
      </View>
    );
  }
  if (inset) {
    return (
      <View style={style}>
        <View style={[styles.inset, shape, { borderColor: border }, !editable && styles.off]}>
          {label ? (
            <Text variant="label" muted style={styles.insetLabel}>
              {label}
            </Text>
          ) : null}
          {input}
          <FocusRing on={lit} radius={ring} />
        </View>
        {note}
      </View>
    );
  }
  return (
    <View style={style}>
      {label ? (
        <Text variant="label" muted style={styles.label}>
          {label}
        </Text>
      ) : null}
      <View style={[styles.box, layout.row, shape, { borderColor: border }, !editable && styles.off]}>
        {input}
        {right ? <View style={styles.right}>{right}</View> : null}
        <FocusRing on={lit} radius={ring} />
      </View>
      {note}
    </View>
  );
}

const styles = themed(() => ({
  box: {
    minHeight: size.button.lg,
    borderRadius: radius.field,
    borderWidth: size.border,
    backgroundColor: color.card,
    paddingLeft: space.lg + 2,
    paddingRight: space.sm,
    gap: space.sm,
  },
  input: { flex: 1, minWidth: 0, color: color.white, paddingVertical: space.md, minHeight: size.touch, outlineWidth: 0, outlineStyle: 'solid' },
  large: { ...type.bodyHeavy, fontSize: 20, lineHeight: 26 },
  // `.lbl` des maquettes : 11 px, approche .12 em, décalé de 4 px.
  label: { fontSize: 13, lineHeight: 16, letterSpacing: 1, marginHorizontal: space.xs, marginBottom: space.xs + 2 },
  hint: { marginHorizontal: space.xs + 2, marginTop: space.sm },
  right: { alignSelf: 'center' },
  inset: { borderRadius: radius.field, borderWidth: size.border, backgroundColor: color.card, paddingVertical: 9, paddingHorizontal: space.xl - 2, gap: 1 },
  multiline: { borderRadius: radius.tile },
  insetLabel: { lineHeight: 16, letterSpacing: 1.1 },
  insetInput: { ...type.bodyBold, fontSize: 17, lineHeight: 22 },
  insetHint: { marginTop: 10, lineHeight: 16 },
  insetPad: { paddingVertical: 0, minHeight: 23 },
  off: { opacity: 0.6 },
  hero: { ...type.bodyHeavy, fontSize: 34, lineHeight: 42, textAlign: 'center' },
  heroPad: { paddingVertical: space.sm, minHeight: 58 },
  underline: { height: 3, borderRadius: radius.pill, marginHorizontal: space.xxl },
}));
