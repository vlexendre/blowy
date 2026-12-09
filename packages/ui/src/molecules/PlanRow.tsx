import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Objet } from '../atoms/Objet';
import type { ObjetName } from '../assets/objets';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { balanceTitle } from '../lib/balance';
import { color, themed } from '../theme';
import { SeatFaces, type SeatFace } from './SeatFaces';

export interface PlanRowProps {
  title: string;
  /** Une ligne d'info, deux faits au plus (« 20 h · Un bar ») ; jamais coupée avant l'heure. */
  info: string;
  /** Vignette : l'objet du type de lieu. */
  objet: ObjetName;
  seats: readonly SeatFace[];
  seatsA11y: string;
  /** Mis en avant par le minimoa : étoile sur la vignette. */
  featured?: boolean;
  /** Tablée confirmée (Chats) : coche dans un disque sur la vignette ; l'état est aussi dit dans `accessibilityLabel`. */
  confirmed?: boolean;
  /** Filet sous la ligne (pas sous la dernière). */
  divider?: boolean;
  /** Absent : la ligne se lit, ne se touche pas (aperçu avant la connexion : aucun bouton inactif). */
  onPress?: () => void;
  accessibilityLabel: string;
}

/**
 * Ligne de plan (§9.1) : vignette + titre (deux lignes au plus) + une ligne d'info (icône + heure · lieu) + pile de
 * visages + chevron. Rien d'autre.
 */
export function PlanRow({ title, info, objet, seats, seatsA11y, featured = false, confirmed = false, divider = true, onPress, accessibilityLabel }: PlanRowProps) {
  return (
    <Wrap onPress={onPress} accessibilityLabel={accessibilityLabel} style={[styles.row, divider && styles.divider]}>
      <View style={styles.thumb}>
        <Objet name={objet} size={52} />
        {featured ? <Objet name="etoile" size={22} style={styles.star} /> : null}
        {confirmed ? (
          <View style={styles.check}>
            <Glyph name="check" size={14} color={color.dark} />
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text variant="bodyBold" size={17} numberOfLines={3}>
          {balanceTitle(title)}
        </Text>
        <View style={styles.infoRow}>
          <Glyph name="clock" size={15} color={color.mute} />
          {/* L'heure et le type de lieu ne sont jamais coupés : la ligne passe à la ligne s'il le faut. */}
          <Text size={15} muted style={styles.info}>
            {info}
          </Text>
        </View>
        <SeatFaces seats={seats} size={30} accessibilityLabel={seatsA11y} />
      </View>
      {onPress ? <Glyph name="chevron" size={16} color={color.mute} /> : null}
    </Wrap>
  );
}

/** Ligne touchable, ou simple bloc lu d'un seul tenant. */
function Wrap({ onPress, accessibilityLabel, style, children }: { onPress?: () => void; accessibilityLabel: string; style: StyleProp<ViewStyle>; children: ReactNode }) {
  return onPress ? (
    <Pressable onPress={onPress} accessibilityLabel={accessibilityLabel} style={style}>
      {children}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={accessibilityLabel} style={style}>
      {children}
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, minHeight: 88 },
  divider: { borderBottomWidth: 1, borderBottomColor: color.line },
  thumb: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center' },
  star: { position: 'absolute', right: -4, top: -2 },
  check: {
    position: 'absolute',
    right: -6,
    top: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.accent,
    borderWidth: 2,
    borderColor: color.panel,
  },
  body: { flex: 1, gap: 6 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  info: { flex: 1 },
}));
