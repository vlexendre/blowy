import { useEffect } from 'react';
import { Image, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { PetBadge } from '../atoms/PetBadge';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { hapticFor } from '../lib/haptics';
import { ease, fadeTo, springs, useLoop, useReducedMotion } from '../lib/motion';
import { alpha, color, petTint, radius, space, themed, shadow } from '../theme';
import type { PetLook } from '../types';

export interface MapStickerProps {
  pet: PetLook;
  /** Puce sous le visage (prénom, « Toi »). */
  label: string;
  /** Choisi (fiche ouverte) : anneau jaune, un peu plus grand. */
  selected?: boolean;
  /** Toi : puce jaune et onde. */
  me?: boolean;
  /** Présenté aujourd'hui par ton minimoa (V6-GCarte, épingles façon TripBFF) : anneau jaune autour du visage. */
  hot?: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
  /** Entrée : attente avant de se poser (ms) ; null = déjà posé (pas d'animation). */
  landDelay?: number | null;
  /** Désynchronise le flottement de deux autocollants (ms). */
  floatDelay?: number;
  /** Diamètre du visage. Défaut 56. */
  size?: number;
  /**
   * Sa photo (à la place du minimoa). Avant le lien, c'est la vignette déjà très floue faite par le serveur (`blurred` :
   * à peine adoucie ici, minimoa en petit médaillon) ; jamais la photo d'origine.
   */
  photo?: string | null;
  blurred?: boolean;
  /** Venu dans l'app aujourd'hui : pastille verte, comme un statut en ligne. */
  online?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Un minimoa sur la carte (maquette V6-GCarte) : médaillon (`PetBadge`) centré dans un autocollant cerclé de blanc,
 * prénom en puce dessous.
 * Il se pose en rebondissant, flotte doucement au repos, sautille quand on le touche. Animations réduites : posé, fixe.
 */
export function MapSticker({ pet, label, selected, me, hot, onPress, accessibilityLabel, landDelay = null, floatDelay = 0, size = 56, photo = null, blurred = false, online = false, style }: MapStickerProps) {
  const reduced = useReducedMotion();
  const land = useSharedValue(landDelay === null ? 1 : 0);
  const o = useSharedValue(landDelay === null ? 1 : 0);
  const hop = useSharedValue(0);
  const float = useLoop(1700, !me, floatDelay);
  useEffect(() => {
    if (landDelay === null) return;
    if (reduced) {
      land.value = 1;
      o.value = withDelay(Math.min(landDelay, 240), fadeTo(1, 160));
      return;
    }
    o.value = withDelay(landDelay, withTiming(1, { duration: 120 }));
    land.value = withDelay(landDelay, withSpring(1, springs.plush));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const press = () => {
    onPress?.();
    if (reduced) return;
    hop.value = withSequence(withTiming(1, { duration: 150, easing: ease.out }), withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) }), withTiming(0.3, { duration: 100 }), withTiming(0, { duration: 110 }));
    setTimeout(() => hapticFor('land'), 320);
  };
  const body = useAnimatedStyle(() => {
    const k = 1 - land.value;
    return {
      opacity: o.value,
      transform: [{ translateY: -22 * Math.sin(Math.min(1, Math.max(0, k)) * Math.PI) - 16 * hop.value - 3 * float.value }, { scale: 1 - 0.55 * k }],
    };
  });
  const tint = petTint[pet.species];
  const content = (
    <Animated.View style={[styles.col, body]}>
      <View style={[styles.face, { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2 }, hot ? styles.faceHot : null, selected ? styles.faceOn : null]}>
        {/* Le médaillon (tête et épaules, objets de la tête compris), cadré pareil pour les 4 espèces, habillé ou non. */}
        {photo ? (
          <Image source={{ uri: photo }} blurRadius={blurred ? 2 : 0} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityIgnoresInvertColors />
        ) : (
          <PetBadge species={pet.species} outfit={pet.outfit} size={size} background={me ? color.card : tint} roomy style={styles.badge} />
        )}
        {photo && blurred ? (
          <View style={[styles.mark, { right: -size * 0.04, bottom: -size * 0.04 }]}>
            <PetBadge species={pet.species} outfit={pet.outfit} size={Math.round(size * 0.4)} background={tint} />
          </View>
        ) : null}
        {online ? <View style={[styles.online, { top: size * 0.02, right: size * 0.02 }]} /> : null}
      </View>
      {/* La pointe de l'épingle, sous le visage (blanche, jaune pour un présenté du jour). */}
      {me ? null : <View style={[styles.tail, hot ? styles.tailHot : null]} />}
      <View style={[styles.chip, me || selected ? styles.chipOn : null]}>
        <Text variant="bodyHeavy" size={13} color={me || selected ? color.dark : color.white} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Animated.View>
  );
  if (!onPress) {
    return (
      <View style={style} accessible accessibilityLabel={accessibilityLabel} accessibilityRole="image">
        {content}
      </View>
    );
  }
  return (
    <Pressable onPress={press} haptic="selection" scaleTo={0.94} accessibilityLabel={accessibilityLabel} accessibilityState={{ selected: !!selected }} style={style}>
      {content}
    </Pressable>
  );
}

export interface MapBlobProps {
  /** Diamètre. Défaut 54. */
  size?: number;
  /** Désynchronise la pulsation (ms). */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Une silhouette floue (quelqu'un, plus loin, sans identité) : trois disques pâles qui s'estompent vers le bord
 * et respirent lentement. Fixe si animations réduites.
 */
export function MapBlob({ size = 54, delay = 0, style }: MapBlobProps) {
  const t = useLoop(2200, true, delay);
  const breathe = useAnimatedStyle(() => ({ opacity: 0.65 + 0.35 * t.value, transform: [{ scale: 0.94 + 0.08 * t.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ width: size, height: size }, styles.blob, breathe, style]}>
      <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, backgroundColor: alpha(color.white, 0.06) }]} />
      <View style={[styles.ring, { width: size * 0.72, height: size * 0.72, borderRadius: size * 0.36, backgroundColor: alpha(color.white, 0.09) }]} />
      <View style={[styles.ring, { width: size * 0.44, height: size * 0.44, borderRadius: size * 0.22, backgroundColor: alpha(color.white, 0.14) }]} />
    </Animated.View>
  );
}

export interface MapClusterProps {
  /** Combien de personnes dans ce coin (au moins 2). */
  count: number;
  /** Jusqu'à 3 minimoas montrés en pile. */
  pets: readonly PetLook[];
  onPress?: () => void;
  accessibilityLabel: string;
}

/**
 * Plusieurs personnes dans le même coin de la carte : leurs minimoas en pile et leur nombre. On zoome pour les séparer.
 */
export function MapCluster({ count, pets, onPress, accessibilityLabel }: MapClusterProps) {
  const shown = pets.slice(0, 3);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} scaleTo={0.94} style={styles.cluster}>
      <View style={styles.stack}>
        {shown.map((pet, i) => (
          <View key={i} style={[styles.stackFace, { marginLeft: i === 0 ? 0 : -16, zIndex: shown.length - i }]}>
            <PetBadge species={pet.species} outfit={pet.outfit} size={34} background={petTint[pet.species]} roomy />
          </View>
        ))}
      </View>
      <View style={styles.count}>
        <Text variant="bodyHeavy" size={14} color={color.night}>
          {String(count)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = themed(() => ({
  cluster: { alignItems: 'center' },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackFace: { width: 42, height: 42, borderRadius: 21, backgroundColor: color.panel, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.panel, shadowColor: shadow.soft.shadowColor, shadowOpacity: shadow.soft.shadowOpacity, shadowRadius: 6, shadowOffset: { width: 0, height: 4 } },
  count: { marginTop: -10, minWidth: 28, height: 24, paddingHorizontal: 8, borderRadius: 12, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.panel },
  col: { alignItems: 'center', gap: space.xs },
  badge: { alignSelf: 'center' },
  face: { alignItems: 'center', justifyContent: 'center', backgroundColor: color.panel, shadowColor: shadow.soft.shadowColor, shadowOpacity: shadow.soft.shadowOpacity, shadowRadius: 8, shadowOffset: { width: 0, height: 6 } },
  faceHot: { borderWidth: 3, borderColor: color.accentSoft, shadowColor: color.accentSoft, shadowOpacity: 0.5, shadowRadius: 6 },
  tail: { width: 12, height: 12, marginTop: -11, backgroundColor: color.panel, transform: [{ rotate: '45deg' }] },
  tailHot: { backgroundColor: color.accentSoft },
  mark: { position: 'absolute', padding: 2, borderRadius: radius.pill, backgroundColor: color.panel },
  faceOn: { borderWidth: 3, borderColor: color.accent, transform: [{ scale: 1.1 }] },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: color.panel, maxWidth: 160, transform: [{ rotate: '-3deg' }] },
  chipOn: { backgroundColor: color.accent },
  online: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: color.ok, borderWidth: 3, borderColor: color.panel },
  blob: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
}));
