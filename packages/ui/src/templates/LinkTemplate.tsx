import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { IconButton } from '../atoms/IconButton';
import { Medallion } from '../atoms/Medallion';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { useUiStrings } from '../lib/strings';
import { CountChip, speciesRing } from '../molecules/NightKit';
import type { PersonLook, PetLook } from '../types';
import { ScreenTemplate, type ScreenTemplateProps } from './ScreenTemplate';

export interface LinkTemplateProps<K extends string = string> {
  other: PersonLook;
  myPet: PetLook;
  /** « niveau 3 › ». */
  /** Sous le prénom (« 12 jours d’affilée »). */
  subtitle?: string | null;
  /** Série du lien (pastille flamme), seulement si elle est en cours. */
  streak?: { label: string; accessibilityLabel: string } | null;
  /** Toucher l'en-tête : « Le lien » (W-C6). */
  onHeaderPress?: () => void;
  headerHint?: string;
  /** Ancien libellé de niveau (gardé pour la forme ; W-C5 ne le montre plus). */
  levelLabel?: string;
  onLevelPress?: () => void;
  onBack: () => void;
  backLabel?: string;
  /** À incrémenter à chaque passage de niveau : la pastille de niveau rebondit et lâche des confettis. */
  levelUp?: number;
  /** Onglets aujourd'hui · chat · souvenirs. */
  /** Anciens onglets « Chat / Le lien » : W-C5 n'en a plus (l'en-tête ouvre « Le lien »). */
  tabs?: readonly { key: K; label: string }[];
  activeTab?: K;
  onTabChange?: (key: K) => void;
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

/**
 * Un lien, côté chat (W-C5) : le bouton rond de retour, le médaillon du minimoa de l'autre (44 pt, cerclé de sa
 * couleur), son prénom, « 12 jours d’affilée », la pastille de la série ; toucher l'en-tête ouvre « Le lien ».
 */
export function LinkTemplate<K extends string>({
  other,
  subtitle,
  streak,
  onHeaderPress,
  headerHint,
  onBack,
  backLabel,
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
  // W-C5 : l'en-tête à 58 pt du haut sur l'iPhone de la maquette (marge 47) ; jamais plus haut ailleurs.
  const insets = useSafeAreaInsets();
  const top = 11 + Math.max(0, 47 - insets.top);
  const who = (
    <>
      <Medallion species={other.pet.species} outfit={other.pet.outfit} size={44} ring={speciesRing[other.pet.species]} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Typo size={17} weight="display" numberOfLines={1} accessibilityRole="header" leading={1.2}>
          {other.displayName}
        </Typo>
        {subtitle ? (
          <Typo size={13} color={kit.texte2} numberOfLines={1}>
            {subtitle}
          </Typo>
        ) : null}
      </View>
    </>
  );
  const header = (
    <View style={{ paddingHorizontal: 16, paddingTop: top, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable
          onPress={onBack}
          accessibilityLabel={backLabel ?? uiStrings.back}
          style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: kit.filetTuile, backgroundColor: kit.carte, alignItems: 'center', justifyContent: 'center' }}
        >
          <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={kit.blanc} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12.5 4 6.5 10l6 6" />
          </Svg>
        </Pressable>
        {onHeaderPress ? (
          <Pressable onPress={onHeaderPress} scaleTo={1} dimTo={0.7} accessibilityHint={headerHint} accessibilityLabel={[other.displayName, subtitle].filter(Boolean).join(', ')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }}>
            {who}
          </Pressable>
        ) : (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 }}>{who}</View>
        )}
        {streak ? <CountChip icon="flamme" label={streak.label} accessibilityLabel={streak.accessibilityLabel} /> : null}
        {headerAction}
        {onOptions ? <IconButton glyph="more" label={optionsLabel ?? uiStrings.options} onPress={onOptions} size={44} /> : null}
      </View>
      {notice}
    </View>
  );
  return (
    <ScreenTemplate header={header} footer={footer && footerInset ? <View style={{ paddingHorizontal: 16 }}>{footer}</View> : footer} scroll={scroll} padded={false} contentStyle={scroll ? { paddingHorizontal: 16 } : undefined} refreshControl={scroll ? refreshControl : undefined}>
      {children}
    </ScreenTemplate>
  );
}
