import { type ComponentRef, memo, type RefObject, useRef } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { ItemImage } from '../atoms/ItemImage';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { Burst } from '../motion/Burst';
import { PopIn, Shake, type ShakeHandle } from '../motion/PopIn';
import { Verre } from '../atoms/Verre';
import { color, radius, size as sizes, theme, veil, themed } from '../theme';

export type ItemTileState = 'owned' | 'worn' | 'locked' | 'premium';

export interface ItemTileProps {
  /** Identifiant de l'objet (`ITEM_IDS`). */
  id: string;
  /** Nom lu et affiché (`itemLabel[id]`). */
  label: string;
  /** `owned` dans la garde-robe · `worn` porté (cadre jaune) · `locked` à gagner · `premium` à acheter. */
  state: ItemTileState;
  /** Objet à gagner : étape courte (« 2 jours de soins »), affichée à la place du nom. */
  goalText?: string;
  /** Objet à gagner : avancement (mini barre). */
  progress?: { have: number; need: number };
  /** Étiquette des objets premium (« Minimoa+ »). */
  premiumLabel?: string;
  /** Objet premium possédé grâce à Minimoa+ : garde l'étiquette violette (sauf porté ou nouveau). */
  plus?: boolean;
  /** Étiquette d'un objet tout juste débloqué (« nouveau »). */
  newLabel?: string;
  /** Étiquette de l'objet porté (« porté »). */
  wornLabel?: string;
  /** Côté de l'image. Défaut 72. */
  /** État d'un objet possédé, sous son nom (« À toi », W-GardeRobe). */
  ownedLabel?: string;
  imageSize?: number;
  onPress?: () => void;
  accessibilityHint?: string;
  /** Ref de l'image (mesurée pour faire voler l'objet vers le pet, `useFlyTo`). */
  imageRef?: RefObject<ComponentRef<typeof View> | null>;
  /** À incrémenter quand l'objet revient se poser dans sa case (petit rebond). */
  landKey?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Case d'un objet (W-GardeRobe) : le nom et l'état (porté, à toi, à gagner avec son étape et sa mini barre, Minimoa+
 * avec le cadenas de verre). Verrouillé : l'objet tremble au toucher. Nouveau : l'état arrive en « pop » avec des
 * étincelles, une fois. Porté / retiré : petit rebond.
 */
export const ItemTile = memo(function ItemTile({
  id,
  label,
  state,
  goalText,
  progress,
  premiumLabel,
  plus = false,
  newLabel,
  wornLabel,
  ownedLabel,
  imageSize = 72,
  onPress,
  accessibilityHint,
  imageRef,
  landKey = 0,
  style,
}: ItemTileProps) {
  const worn = state === 'worn';
  const locked = state === 'locked';
  const premium = state === 'premium';
  const isNew = !premium && !worn && !!newLabel;
  // W-GardeRobe : le nom, puis l'état en une ligne (« Porté » en jaune, « À toi », « Minimoa+ », l'étape à franchir,
  // « nouveau » en jaune) ; cadenas de verre en coin et filet pointillé pour un objet Minimoa+ pas encore à toi.
  const sub = premium ? premiumLabel : worn ? wornLabel : isNew ? newLabel : locked ? goalText : plus ? premiumLabel : ownedLabel;
  const subOn = worn || isNew;
  const ratio = progress && progress.need > 0 ? Math.max(0, Math.min(1, progress.have / progress.need)) : 0;
  const shake = useRef<ShakeHandle>(null);
  const a11y = [label, sub, progress && locked ? `${progress.have}/${progress.need}` : undefined].filter(Boolean).join(', ');
  const press = onPress
    ? () => {
        if (locked || premium) shake.current?.shake();
        onPress();
      }
    : undefined;
  return (
    <Pressable
      onPress={press}
      disabled={!onPress}
      haptic={locked || premium ? false : 'selection'}
      scaleTo={0.94}
      bounceKey={`${state}:${landKey}`}
      accessibilityLabel={a11y}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected: worn, disabled: !onPress }}
      style={[styles.tile, worn && styles.worn, premium && styles.premium, style]}
    >
      <Shake ref={shake} distance={5} haptic={locked || premium ? 'error' : false}>
        <View ref={imageRef} collapsable={false}>
          <ItemImage id={id} size={imageSize} style={locked || premium ? styles.locked : undefined} />
        </View>
      </Shake>
      <Text variant="bodyHeavy" size={14} center numberOfLines={1} color={color.white}>
        {label}
      </Text>
      {sub ? (
        <PopIn onMount={isNew} delay={isNew ? 380 : 0} pointerEvents="none">
          <Text size={13} center numberOfLines={1} color={subOn ? color.accent : color.mute}>
            {sub}
          </Text>
        </PopIn>
      ) : null}
      {locked && progress ? (
        <View style={styles.mini}>
          <View style={[styles.miniFill, { width: `${ratio * 100}%` }]} />
        </View>
      ) : null}
      {premium ? (
        <View style={styles.lock} pointerEvents="none">
          <Verre name="cadenas" size={26} />
        </View>
      ) : null}
      {isNew ? <Burst kind="sparkles" trigger={1} seed={id} count={5} spread={22} size={9} style={styles.sparkle} /> : null}
    </Pressable>
  );
});

const styles = themed(() => ({
  // W-GardeRobe `item` : 118 de haut, rayon 28, surface, filet ; porté : filet jaune 2 ; Minimoa+ : pointillé.
  tile: {
    flex: 1,
    minWidth: sizes.touch,
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: radius.tile,
    backgroundColor: color.panel,
    borderWidth: sizes.border,
    borderColor: theme.verre.filet,
  },
  worn: { borderWidth: 2, borderColor: color.accent },
  premium: { borderStyle: 'dashed', borderColor: theme.verre.filetFort },
  locked: { opacity: 0.55 },
  mini: { width: '60%', height: 4, marginTop: 3, borderRadius: radius.pill, backgroundColor: veil.glassStrong, overflow: 'hidden' },
  miniFill: { height: '100%', backgroundColor: color.accent },
  lock: { position: 'absolute', top: 6, right: 6 },
  sparkle: { position: 'absolute', left: '50%', top: '50%' },
}));
