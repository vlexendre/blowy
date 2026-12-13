import { CARE_ACTIONS, type CareAction } from '@blowy/domain';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { type CareProp, propImage } from '../assets/misc';
import type { VerreName } from '../assets/verre';
import { Verre } from '../atoms/Verre';
import { type CareLevel, CareButton } from '../molecules/CareButton';
import type { PetLure } from '../motion/pets/lure';
import { color, radius, shadow, themed } from '../theme';

export interface CareBarProps {
  /** Libellés des gestes (`careLabel` de @blowy/content accepté tel quel). */
  labels: Record<CareAction, { action: string; refused: string }>;
  /** Gestes que le pet accepte maintenant (`canCare(needs, action)`) ; les autres sont estompés. */
  available: Record<CareAction, boolean>;
  onCare: (action: CareAction) => void;
  /** Appui sur un geste refusé. */
  onRefused?: (action: CareAction) => void;
  /** Gestes conseillés (disque jaune). Jamais sur l'accueil : le seul jaune y est l'étape du jour. */
  hot?: Partial<Record<CareAction, boolean>>;
  /** Geste en cours d'envoi : les autres sont inactifs. */
  busy?: CareAction | null;
  /**
   * Lien avec le pet (`usePetLure`, le même que `PetStage lure`) : on peut alors glisser un soin jusqu'au pet
   * (appuyer, glisser, lâcher sur lui). Le tap reste le geste principal.
   */
  lure?: PetLure;
  /** Niveau du besoin comblé par chaque geste (barre sous le libellé) : remplace un `NeedsPanel` à part. */
  levels?: Partial<Record<CareAction, CareLevel>>;
  /** Diamètre des disques. Défaut 56. */
  size?: number;
  /** Gestes montrés, dans l'ordre (défaut : les quatre). L'accueil n'en montre que trois : le câlin se fait en touchant le minimoa. */
  actions?: readonly CareAction[];
  /** Pictos à la place des objets réels des soins. */
  icons?: Partial<Record<CareAction, ReactNode>>;
  /** Ce que chaque soin porte quand on le glisse jusqu'au pet (`careProp` : pomme, cookie, balle, coussin…). */
  carry?: Partial<Record<CareAction, CareProp | null>>;
  /** Pastille sombre de disques sans libellé, posée dans le panneau du minimoa (V6-GAccueil `.soins`). */
  compact?: boolean;
  /**
   * Rangée centrée à cheval sur le bas de la scène (V7-Accueil `.soins`) : disques blancs de `size` (56, 48 sur petit
   * écran), objet centré (3/4 du disque), libellés dessous sauf `hideLabels` (lus quand même), coche sur un geste comblé.
   */
  row?: boolean;
  hideLabels?: boolean;
  /**
   * Tuiles de verre en rangée (W-Soin) : une tuile de 84 pt par soin, libellé dedans, puis `extra` (« Habiller ») ;
   * `selected` : le dernier geste, filet jaune.
   */
  tiles?: boolean;
  selected?: CareAction | null;
  extra?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Objets de verre des soins (charte « la nuit qui brille ») : bol, balle, lune, cœur. */
export const CARE_OBJETS: Record<CareAction, VerreName> = { feed: 'bol', play: 'balle', nap: 'lune', cuddle: 'coeur' };

/** Les quatre soins (nourrir, jouer, sieste, câlin) dans une carte, en disques ronds centrés sur leur objet (V6-Accueil). */
export function CareBar({ labels, available, onCare, onRefused, hot, busy, lure, levels, size = 56, actions = CARE_ACTIONS, icons, carry, compact = false, row = false, hideLabels = false, tiles = false, selected = null, extra, style }: CareBarProps) {
  const object = Math.round(size * (row ? 0.75 : 0.66));
  if (tiles) {
    return (
      <View style={[styles.tiles, style]}>
        {actions.map((a) => (
          <CareButton
            key={a}
            tile
            selected={selected === a}
            label={labels[a].action}
            icon={icons?.[a] ?? <Verre name={CARE_OBJETS[a]} size={48} />}
            carry={carry?.[a] ? <Image source={propImage(carry[a] as CareProp)} contentFit="contain" style={{ width: 40, height: 40 }} /> : undefined}
            size={48}
            refused={!available[a]}
            refusedLabel={labels[a].refused}
            onRefusedPress={onRefused ? () => onRefused(a) : undefined}
            loading={busy === a}
            disabled={!!busy && busy !== a}
            onPress={() => onCare(a)}
            lure={lure}
          />
        ))}
        {extra}
      </View>
    );
  }
  return (
    <View style={[row ? [styles.row, { gap: hideLabels ? 24 : 16 }] : compact ? styles.pill : styles.card, style]}>
      {actions.map((a) => {
        const button = (
          <CareButton
            key={a}
            label={labels[a].action}
            icon={icons?.[a] ?? <Verre name={CARE_OBJETS[a]} size={object} />}
            carry={carry?.[a] ? <Image source={propImage(carry[a] as CareProp)} contentFit="contain" style={{ width: Math.round(size * 0.62), height: Math.round(size * 0.62) }} /> : undefined}
            size={size}
            level={levels?.[a]}
            hot={!!hot?.[a]}
            refused={!available[a]}
            refusedLabel={labels[a].refused}
            onRefusedPress={onRefused ? () => onRefused(a) : undefined}
            loading={busy === a}
            disabled={!!busy && busy !== a}
            onPress={() => onCare(a)}
            lure={lure}
            hideLabel={compact || hideLabels}
            onScene={compact}
            raised={row}
            style={compact ? { flex: 0, minWidth: size } : row ? { flex: 0, width: Math.max(size, hideLabels ? size : 64) } : undefined}
          />
        );
        // Rangée V7 : une colonne fixe par soin (64 pt, ou le disque seul), le disque et son objet centrés dedans.
        return row ? (
          <View key={a} style={{ width: hideLabels ? size : Math.max(size, 64), alignItems: 'center' }}>
            {button}
          </View>
        ) : (
          button
        );
      })}
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start' },
  tiles: { flexDirection: 'row', gap: 10, alignItems: 'stretch' },
  // Soins posés sur la scène : disques blancs translucides, sans pastille autour (§9.11).
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 0, borderRadius: radius.pill },
  // `.card.row`, à l'échelle de densité, aérée en hauteur : padding 16 4, rayon des cartes.
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    paddingHorizontal: 4,
    borderRadius: radius.card,
    backgroundColor: color.panel,
    ...shadow.card,
  },
}));
