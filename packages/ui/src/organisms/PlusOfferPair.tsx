import { View } from 'react-native';

import { Glyph } from '../atoms/Glyph';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, inner, radius, themed } from '../theme';

/** Une offre de Minimoa+ (V7-Plus) : les prix arrivent mis en forme par l'app (magasin, sinon domaine). */
export interface PlusOfferTile<K extends string = string> {
  key: K;
  /** « Par an », « Par mois ». */
  name: string;
  /** Montant facturé à chaque période (« 59,99 € ») : le prix le plus grand (App Store 3.1.2). */
  amount: string;
  /** Ligne grise : « soit 5,00 € par mois » (annuelle), « Facturé chaque mois » (mensuelle). */
  line: string;
  /** Pastille au-dessus (remise réelle contre douze mensualités : « -67 % sur l’année »). */
  badge?: string | null;
  accessibilityLabel: string;
}

export interface PlusOfferPairProps<K extends string> {
  offers: readonly PlusOfferTile<K>[];
  selected?: K;
  onSelect?: (key: K) => void;
  /** Nom du groupe de choix, lu par VoiceOver. */
  label?: string;
  compact?: boolean;
}

const PAD = 14;
const CHECK = 28;

/**
 * Les offres côte à côte (V7-Plus) : cartes blanches, la choisie cerclée de l'accent avec une coche ronde en haut à
 * droite (une forme, pas seulement une teinte) ; la remise de l'annuelle en pastille d'encre à cheval sur son bord haut.
 */
export function PlusOfferPair<K extends string>({ offers, selected, onSelect, label, compact }: PlusOfferPairProps<K>) {
  const anyBadge = offers.some((o) => o.badge);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.row, anyBadge && styles.rowBadge]}>
      {offers.map((o) => {
        const on = o.key === selected;
        return (
          <Pressable
            key={o.key}
            onPress={() => onSelect?.(o.key)}
            haptic="selection"
            scaleTo={0.98}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.accessibilityLabel}
            style={[styles.card, compact && styles.cardCompact, on ? styles.on : styles.off]}
          >
            <Text size={15} muted numberOfLines={1} style={styles.name}>
              {o.name}
            </Text>
            <Text variant="bodyHeavy" size={compact ? 24 : 27} numberOfLines={1} adjustsFontSizeToFit>
              {o.amount}
            </Text>
            <Text size={14} muted>
              {o.line}
            </Text>
            {on ? (
              <View style={styles.check} pointerEvents="none">
                <Glyph name="check" size={14} color={color.pure} />
              </View>
            ) : null}
            {o.badge ? (
              <View style={styles.badge} pointerEvents="none">
                <Text variant="bodyBold" size={14} color={color.dark} numberOfLines={1}>
                  {o.badge}
                </Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  rowBadge: { paddingTop: 12 },
  card: {
    flex: 1,
    flexBasis: 0,
    minHeight: 92,
    padding: PAD,
    paddingTop: PAD + 2,
    gap: 2,
    borderRadius: radius.card,
    borderWidth: 2,
    backgroundColor: color.panel,
  },
  cardCompact: { minHeight: 84, paddingTop: PAD },
  on: { borderColor: color.link },
  off: { borderColor: 'transparent' },
  name: { paddingRight: CHECK },
  // Coche : cercle de l'accent, centré sur la ligne du nom ; rayon concentrique à la carte.
  check: {
    position: 'absolute',
    top: PAD - 4,
    right: PAD - 4,
    width: CHECK,
    height: CHECK,
    borderRadius: CHECK / 2,
    backgroundColor: color.link,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -14,
    left: 8,
    maxWidth: '110%',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: inner(radius.card, 8),
    backgroundColor: color.accent,
  },
}));
