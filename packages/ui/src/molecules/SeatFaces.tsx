import type { FaceVisibility } from '@blowy/domain';
import { useTrait } from '../lib/ink';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Avatar } from '../atoms/Avatar';
import { Text } from '../atoms/Text';
import { color, extra, themed } from '../theme';
import type { PetLook } from '../types';

/** Une place de la tablée : un visage (flou ou net, minimoa en médaillon), ou une place libre. */
export type SeatFace =
  | { key: string; free?: false; face: FaceVisibility; uri: string | null; pet: PetLook; name?: string | null }
  | { key: string; free: true }
  /** Place prise dont on ne connaît que l'existence (carte d'un plan) : un disque plein, sans visage. */
  | { key: string; free?: false; anonymous: true };

export interface SeatFacesProps {
  seats: readonly SeatFace[];
  /** Diamètre d'un visage. Défaut 30 (ligne de liste) ; 56 sur la fiche. */
  size?: number;
  /** `pile` : chaque visage mord sur le précédent (listes, cartes) ; `row` : côte à côte, prénoms dessous (tablée confirmée). */
  layout?: 'pile' | 'row';
  /** Au plus ce nombre de disques ; au-delà, « +n » (le libellé lu dit toujours tout). */
  max?: number;
  /** Lu en une fois (« 4 places prises sur 6 »). */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

/** Cercle pointillé = place libre, et rien d'autre (§9.5). */
function FreeSeat({ size }: { size: number }) {
  const trait = useTrait() ?? extra.trait;
  const r = size / 2 - 1.5;
  return (
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trait} strokeWidth={2} strokeDasharray="5 5" />
    </Svg>
  );
}

/**
 * Les visages se chevauchent (pile) ; les places libres sont côte à côte, sans chevauchement.
 * La tablée en visages : les places prises puis les places libres. Les visages arrivent déjà floutés par le serveur
 * (`face` = `blurred` : la vignette, minimoa en médaillon) ; rien n'est flouté ici.
 */
export function SeatFaces({ seats, size = 30, layout = 'pile', max, accessibilityLabel, style }: SeatFacesProps) {
  const pile = layout === 'pile';
  // Au plus `max` disques, puis « +n » (ligne compacte en 375 : jamais sous le chevron).
  const hidden = max !== undefined && seats.length > max ? seats.length - (max - 1) : 0;
  const shown = hidden ? seats.slice(0, max! - 1) : seats;
  // Chevauchement léger (~10 %) : le médaillon d'espèce de chaque visage reste visible.
  const overlap = pile ? -Math.round(size * 0.1) : 0;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={[styles.row, !pile && styles.gapRow, style]}>
      {shown.map((s, i) => (
        <View key={s.key} style={[styles.cell, i > 0 && { marginLeft: s.free ? 4 : overlap }, !pile && { width: size + 10 }]}>
          {s.free ? (
            <FreeSeat size={size} />
          ) : 'anonymous' in s ? (
            <View style={[styles.disc, { width: size, height: size, borderRadius: size / 2 }]} />
          ) : (
            <Avatar size={size} uri={s.uri} face={s.face} pet={s.pet} name={s.name ?? undefined} accessibilityLabel={undefined} />
          )}
          {!pile && !s.free && !('anonymous' in s) && s.name ? (
            <Text size={14} numberOfLines={1} style={styles.name}>
              {s.name}
            </Text>
          ) : null}
        </View>
      ))}
      {hidden ? (
        <View style={[styles.more, { width: size, height: size, borderRadius: size / 2, marginLeft: 4 }]}>
          <Text variant="bodyBold" size={Math.max(11, Math.round(size * 0.42))} muted>
            {`+${hidden}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  more: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.card },
  gapRow: { gap: 6, flexWrap: 'wrap', rowGap: 10 },
  cell: { alignItems: 'center' },
  disc: { backgroundColor: extra.trait, opacity: 0.55, borderWidth: 2, borderColor: color.night },
  name: { marginTop: 4, color: color.white, textAlign: 'center' },
}));
