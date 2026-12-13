import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../atoms/IconButton';
import { Text } from '../atoms/Text';
import { AvatarPair } from '../molecules/AvatarPair';
import { LevelPill } from '../molecules/LevelPill';
import { type SegmentedTabItem, SegmentedTabs } from '../molecules/SegmentedTabs';
import { hapticFor } from '../lib/haptics';
import { layout } from '../lib/styles';
import { useBurst } from '../motion/MotionHost';
import { PopIn } from '../motion/PopIn';
import { space, veil, themed } from '../theme';
import type { PersonLook, PetLook } from '../types';
import { ScreenTemplate, type ScreenTemplateProps } from './ScreenTemplate';
import { useUiStrings } from '../lib/strings';

export interface LinkTemplateProps<K extends string = string> {
  other: PersonLook;
  myPet: PetLook;
  /** « niveau 3 › ». */
  levelLabel: string;
  onLevelPress?: () => void;
  onBack: () => void;
  backLabel?: string;
  /** À incrémenter à chaque passage de niveau : la pastille de niveau rebondit et lâche des confettis. */
  levelUp?: number;
  /** Onglets aujourd'hui · chat · souvenirs. */
  tabs: readonly SegmentedTabItem<K>[];
  activeTab: K;
  onTabChange: (key: K) => void;
  children?: ReactNode;
  /** Pied collant (composer du chat). */
  footer?: ReactNode;
  /** Pied aux marges du contenu (boutons de « Le lien ») ; le composer garde les siennes. */
  footerInset?: boolean;
  /** Corps défilant ; défaut faux (le chat gère sa liste). */
  scroll?: boolean;
  /** Bouton « … » à droite de la pastille de niveau (signaler, bloquer, quitter). */
  onOptions?: () => void;
  optionsLabel?: string;
  /** Tirer pour rafraîchir (corps défilant seulement). */
  refreshControl?: ScreenTemplateProps['refreshControl'];
  /** Commande en plus à gauche du « … » (interrupteur des minimoas, `MinimoaSwitch`). */
  headerAction?: ReactNode;
  /** Bandeau sous les onglets (au-dessus du corps), par exemple une explication à lire une fois. */
  notice?: ReactNode;
}

/** Gabarit d'un lien : en-tête (pets, nom, niveau), onglets, corps. Plus de vies ni de compteur (ADA-2027 item 27). */
export function LinkTemplate<K extends string>({
  other,
  myPet,
  levelLabel,
  onLevelPress,
  onBack,
  backLabel,
  levelUp = 0,
  tabs,
  activeTab,
  onTabChange,
  children,
  footer,
  footerInset = false,
  scroll = false,
  onOptions,
  optionsLabel,
  refreshControl,
  headerAction,
  notice,
}: LinkTemplateProps<K>) {
  const uiStrings = useUiStrings();
  const level = useRef<ComponentRef<typeof View>>(null);
  const burst = useBurst();
  useEffect(() => {
    if (!levelUp) return;
    hapticFor('celebrate');
    level.current?.measureInWindow((x, y, w, h) => burst({ kind: 'confetti', x: x + w / 2, y: y + h / 2 }));
  }, [levelUp, burst]);
  const header = (
    <View style={[styles.head, styles.inset]}>
      <View style={[layout.row, styles.top, headerAction ? styles.tight : null]}>
        <IconButton glyph="back" label={backLabel ?? uiStrings.back} onPress={onBack} size={40} style={styles.back} />
        <AvatarPair size={headerAction ? 34 : 40} first={{ pet: myPet, hidden: true }} second={{ pet: other.pet, uri: other.avatarUrl, face: other.face, name: other.displayName }} />
        <View style={[layout.grow, styles.shrink]}>
          <Text variant="bodyHeavy" size={19} numberOfLines={1} accessibilityRole="header" style={styles.name}>
            {other.displayName}
          </Text>
        </View>
        <View ref={level} collapsable={false} style={styles.level}>
          <PopIn trigger={levelUp} onMount={false}>
            <LevelPill label={levelLabel} onPress={onLevelPress} />
          </PopIn>
        </View>
        {headerAction}
        {onOptions ? <IconButton glyph="more" label={optionsLabel ?? uiStrings.options} onPress={onOptions} size={40} style={styles.back} /> : null}
      </View>
      {/* Segmenté compact iOS, marges de 16 (le haut a déjà les siennes), sans carte autour. */}
      <SegmentedTabs items={tabs} activeKey={activeTab} onChange={onTabChange} style={styles.segment} />
      {notice}
    </View>
  );
  return (
    <ScreenTemplate header={header} footer={footer && footerInset ? <View style={styles.inset}>{footer}</View> : footer} scroll={scroll} padded={false} contentStyle={scroll ? styles.inset : undefined} refreshControl={scroll ? refreshControl : undefined}>
      {children}
    </ScreenTemplate>
  );
}

// Maquettes (`.hd`, `.tabs3`) : en-tête à 14 pt des bords, onglets 10 pt sous la rangée du haut.
const EDGE = 14;

const styles = themed(() => ({
  head: { gap: 10, paddingTop: 2 },
  top: { gap: 10 },
  /** Une commande de plus dans l'en-tête : un peu moins d'air, pour que le prénom reste lisible. */
  tight: { gap: 7 },
  back: { backgroundColor: veil.track },
  shrink: { minWidth: 0 },
  name: { lineHeight: 20 },
  level: { marginLeft: 'auto', paddingLeft: space.xs },
  /** Marges de 14 pt (le gabarit de base en met 16) ; le chat gère les siennes dans sa liste. */
  inset: { paddingHorizontal: EDGE },
  // 14 + 2 : le segmenté à 16 pt des bords de l'écran.
  segment: { marginHorizontal: 16 - EDGE },
}));
