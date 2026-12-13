import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, theme, themed } from '../theme';

/** Hauteur d'une tuile d'action (W-Soin : 84 pt, rayon 30). */
export const GLASS_TILE_HEIGHT = 84;

/**
 * Tuile d'action de verre (W-Soin `act`) : l'objet de verre au-dessus de son libellé, sur la surface ; filet jaune de
 * 2 pt quand elle est choisie (le dernier geste). Utilisée telle quelle pour « Habiller », et par `CareButton tile`.
 */
export function GlassTileFace({ icon, label, selected, dim }: { icon: ReactNode; label: string; selected?: boolean; dim?: boolean }) {
  return (
    <View style={[styles.tile, selected ? styles.on : null, dim ? styles.dim : null]}>
      {icon}
      <Text variant="bodyHeavy" size={13} center numberOfLines={1} color={color.white}>
        {label}
      </Text>
    </View>
  );
}

export function GlassTile({
  icon,
  label,
  onPress,
  selected,
  accessibilityLabel,
  style,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  selected?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ selected: !!selected }} style={[styles.root, style]}>
      <GlassTileFace icon={icon} label={label} selected={selected} />
    </Pressable>
  );
}

const styles = themed(() => ({
  root: { flex: 1 },
  tile: {
    height: GLASS_TILE_HEIGHT,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: theme.verre.filet,
    backgroundColor: color.panel,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  on: { borderWidth: 2, borderColor: color.accent },
  dim: { opacity: 0.55 },
}));
