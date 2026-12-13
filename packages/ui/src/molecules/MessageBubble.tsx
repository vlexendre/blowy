import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Avatar } from '../atoms/Avatar';
import { Figure } from '../atoms/Figure';
import { Glyph } from '../atoms/Glyph';
import { Icon } from '../atoms/Icon';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { fadeTo, springs, useReducedMotion } from '../lib/motion';
import { TypingDots } from '../motion/TypingDots';
import { alpha, color, craft, motion, petTint, radius, shadow, space, veil, themed } from '../theme';
import type { MessageLook, MessageStatus, PersonLook, PetLook, PetRoleLook } from '../types';

export interface MessageBubbleProps {
  message: Pick<MessageLook, 'author' | 'kind' | 'body' | 'mediaUrl'> & { petRole?: PetRoleLook | null };
  /** Nom au-dessus de la bulle (prénom de l'autre, nom du pet). */
  name?: string;
  /** Pet auteur (`my_pet` / `other_pet`) : visage et couleur du nom. */
  pet?: PetLook;
  /** L'autre personne (`other`) : avatar selon la visibilité du visage. */
  person?: Pick<PersonLook, 'avatarUrl' | 'face' | 'pet' | 'displayName'>;
  /** Suite d'un message du même auteur : ni nom ni avatar. */
  continued?: boolean;
  /** Libellé lu de la photo. */
  photoLabel?: string;
  onPhotoPress?: () => void;
  /** Photo encore cachée (`kind: 'photo'` sans `mediaUrl`) : texte de la case verrouillée. */
  lockedPhotoLabel?: string;
  /** Couleur du nom au-dessus de la bulle (défaut : `petTint` du pet, blanc pour une personne). */
  nameColor?: string;
  /** Fond du disque de l'avatar du pet (défaut : `petTint`, Nino en jaune). */
  avatarBg?: string;
  /** Visage de la personne encore caché : disque dégradé rose → violet à la place de l'avatar (V6-Chat). */
  hiddenFace?: boolean;
  /** Fondu à l'apparition (défaut vrai). Faux quand la liste gère elle-même l'entrée de ses bulles. */
  fade?: boolean;
  /** L'auteur écrit : « … » qui sautillent dans la bulle à la place du texte (puis le texte arrive en « pop »). */
  typing?: boolean;
  /**
   * Entrée d'un message qui vient d'arriver : `send` (le mien) monte depuis le champ de saisie ; `receive` (l'autre,
   * un pet) : la tête sort par le bas, la bulle s'ouvre depuis l'avatar. Fondu court si animations réduites.
   */
  enter?: 'send' | 'receive';
  /** Libellé lu des « … » (« gaston écrit… »). */
  typingLabel?: string;
  /** Appui long sur la bulle (signaler un message). */
  onLongPress?: () => void;
  /** Libellé lu de l'appui long (« Signaler ce message »). */
  longPressHint?: string;
  /** Message à soi pas encore confirmé (envoi optimiste) : `sending` (bulle un peu pâle), `failed` (à réessayer). */
  status?: MessageStatus;
  /** Sous une bulle en route depuis un moment (« Envoi… »). */
  sendingLabel?: string;
  /** Sous une bulle pas partie (« Pas envoyé · Réessayer ») : la toucher appelle `onRetry`. */
  failedLabel?: string;
  onRetry?: () => void;
}

/** Une bulle en route n'affiche « Envoi… » qu'au-delà de ce délai (un envoi normal ne fait rien clignoter). */
const SENDING_HINT_AFTER = 900;

const AVATAR = 30;

/** Une bulle du chat : moi (jaune, à droite), l'autre (blanche), un pet (nuit + visage), ou une pastille centrée. */
export const MessageBubble = memo(function MessageBubble({
  message,
  name,
  pet,
  person,
  continued,
  photoLabel,
  onPhotoPress,
  lockedPhotoLabel,
  nameColor: nameTint,
  avatarBg,
  hiddenFace,
  fade = true,
  typing,
  enter,
  typingLabel,
  onLongPress,
  longPressHint,
  status,
  sendingLabel,
  failedLabel,
  onRetry,
}: MessageBubbleProps) {
  const { author, kind, body, mediaUrl, petRole } = message;
  const entrance = useEntrance(enter, !!typing);

  if (author === 'system' || kind === 'event') {
    const isEvent = kind === 'event';
    return (
      <Animated.View
        entering={fade ? FadeIn : undefined}
        style={[styles.pill, isEvent ? styles.eventPill : null, entrance.row]}
        accessible
        accessibilityRole="text"
      >
        {isEvent ? <Icon name="etoiles" size={16} /> : null}
        <Text
          variant="bodyBold"
          size={12}
          muted={!isEvent}
          color={isEvent ? color.accent : undefined}
          center
          style={styles.pillText}
        >
          {body ?? ''}
        </Text>
      </Animated.View>
    );
  }

  const mine = author === 'me';
  const isPet = author === 'my_pet' || author === 'other_pet';
  const nameColor = nameTint ?? (isPet && pet ? petTint[pet.species] : color.white);
  const showHead = !mine && !continued;

  const tint = isPet && pet ? petTint[pet.species] : null;
  const role = isPet ? (petRole ?? null) : null;
  const petLook = tint && pet ? roleLook(role, tint, pet.species) : null;
  // Bulle de minimoa pleine (V6-GChat) : texte sombre, sauf sur le violet de Pia.
  const petInk = petLook?.ink ?? color.white;
  const petStyle = petLook ? [styles.petBubble, petLook.bubble] : styles.petBubble;

  const content = typing ? (
    <View
      style={[styles.bubble, styles.typing, isPet ? petStyle : styles.other]}
      accessible
      accessibilityLabel={typingLabel}
    >
      <TypingDots color={isPet ? petInk : color.white} size={7} />
    </View>
  ) : kind === 'photo' && mediaUrl ? (
    <Pressable
      onPress={onPhotoPress}
      disabled={!onPhotoPress}
      accessibilityRole="image"
      accessibilityLabel={photoLabel ?? body ?? undefined}
      scaleTo={0.98}
    >
      <Image
        source={{ uri: mediaUrl }}
        contentFit="cover"
        transition={150}
        style={[styles.photo, mine ? styles.mineRadius : styles.otherRadius]}
      />
    </Pressable>
  ) : kind === 'photo' && !body ? (
    <View
      style={[styles.locked, mine ? styles.mineRadius : styles.otherRadius]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={lockedPhotoLabel ?? photoLabel}
    >
      <Glyph name="lock" size={22} color={color.white} />
      {lockedPhotoLabel ? (
        <Text variant="bodyBold" size={13} color={color.white} center>
          {lockedPhotoLabel}
        </Text>
      ) : null}
    </View>
  ) : (
    <View style={[styles.bubble, mine ? styles.mine : isPet ? petStyle : styles.other]}>
      {petLook?.wash ? (
        <LinearGradient
          colors={petLook.wash}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {role === 'guard' ? <Glyph name="lock" size={13} color={color.mute} style={styles.guardLock} /> : null}
      <Text
        variant={isPet && role !== 'guard' ? 'h3' : 'body'}
        size={isPet && role !== 'guard' ? 15 : 16}
        exact
        color={isPet ? petInk : mine ? color.dark : color.white}
        style={isPet && role !== 'guard' ? styles.petText : styles.bodyText}
      >
        {body ?? ''}
      </Text>
    </View>
  );
  const pressable =
    onLongPress && !typing ? (
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={380}
        haptic={false}
        scaleTo={0.97}
        accessibilityRole="text"
        accessibilityHint={longPressHint}
        accessibilityActions={longPressHint ? [{ name: 'longpress', label: longPressHint }] : undefined}
        onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'longpress' ? onLongPress() : undefined)}
      >
        {content}
      </Pressable>
    ) : (
      content
    );

  return (
    <Animated.View
      entering={fade ? FadeIn : undefined}
      style={[styles.row, mine ? styles.rowMine : null, entrance.row]}
    >
      {!mine && (isPet || person) ? (
        <Animated.View style={[styles.avatarSlot, isPet ? styles.petSlot : null, entrance.avatar]}>
          {continued ? null : isPet && pet ? (
            // W-C5 : le minimoa en pied (56 pt), à côté de sa réplique penchée.
            <Figure species={pet.species} outfit={pet.outfit} w={56} h={72} flat />
          ) : person && hiddenFace ? (
            <LinearGradient
              colors={[color.rose, color.coral]}
              start={{ x: 0.18, y: 0.05 }}
              end={{ x: 0.82, y: 0.95 }}
              style={styles.hiddenFace}
            />
          ) : person ? (
            <Avatar
              size={AVATAR}
              uri={person.avatarUrl}
              face={person.face}
              pet={person.pet}
              name={person.displayName}
            />
          ) : null}
        </Animated.View>
      ) : null}
      <View style={styles.column}>
        {showHead && name ? (
          <Text variant="bodyHeavy" size={13} color={nameColor} style={styles.who}>
            {name}
          </Text>
        ) : null}
        <Animated.View
          style={[
            mine ? styles.originMine : styles.originOther,
            entrance.bubble,
            status ? styles.unconfirmed : null,
          ]}
        >
          {pressable}
        </Animated.View>
        {mine && status ? (
          <SendState
            status={status}
            sendingLabel={sendingLabel}
            failedLabel={failedLabel}
            onRetry={onRetry}
          />
        ) : null}
      </View>
    </Animated.View>
  );
});

/** Sous une bulle à soi pas encore confirmée : « Envoi… » (après un délai) ou « Pas envoyé · Réessayer ». */
function SendState({
  status,
  sendingLabel,
  failedLabel,
  onRetry,
}: Pick<MessageBubbleProps, 'sendingLabel' | 'failedLabel' | 'onRetry'> & { status: MessageStatus }) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (status !== 'sending') return;
    setLate(false);
    const timer = setTimeout(() => setLate(true), SENDING_HINT_AFTER);
    return () => clearTimeout(timer);
  }, [status]);
  if (status === 'failed') {
    return (
      <Pressable
        onPress={onRetry}
        disabled={!onRetry}
        accessibilityRole="button"
        accessibilityLabel={failedLabel}
        hitSlop={10}
        scaleTo={0.96}
        haptic="light"
        style={styles.state}
      >
        <Text variant="bodyBold" size={13} color={color.coral}>
          {failedLabel ?? ''}
        </Text>
      </Pressable>
    );
  }
  if (!late || !sendingLabel) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(motion.fast)}
      style={styles.state}
      accessibilityLiveRegion="polite"
    >
      <Text size={13} muted>
        {sendingLabel}
      </Text>
    </Animated.View>
  );
}

/** Dégradé plein de chaque minimoa (V6-GChat : Nino jaune, Suzie rose, Gaston orange, Pia violette). */
/** Dégradé de la bulle de chaque minimoa : sa couleur (encre des scènes dessus). */
const PET_WASH = {
  nino: craft.nino.gradient,
  suzie: craft.suzie.gradient,
  gaston: craft.gaston.gradient,
  pia: craft.pia.gradient,
} as const;

/**
 * Bulle d'un minimoa (W-C5) : un autocollant blanc à l'encre sombre, penché de 2°, posé dans le chat. La relance garde
 * un bord pointillé (blanc, sur la nuit) ; le garde-fou reste nuit calme avec un cadenas (visible par toi seul).
 */
function roleLook(
  role: PetRoleLook | null,
  _tint: string,
  _species: keyof typeof PET_WASH,
): { bubble: object; wash?: readonly [string, string]; ink: string } {
  if (role === 'guard')
    return {
      bubble: { borderColor: veil.glassStrong, backgroundColor: color.panel, paddingLeft: space.md + 18 },
      ink: color.white,
    };
  if (role === 'nudge')
    return {
      bubble: { borderColor: color.white, borderWidth: 1.5, borderStyle: 'dashed', backgroundColor: 'transparent' },
      ink: color.white,
    };
  return { bubble: { borderWidth: 0, backgroundColor: color.pure, transform: [{ rotate: '-2deg' }] }, ink: color.scene };
}

/**
 * Entrée d'une bulle qui vient d'arriver (voir `enter`). La bulle envoyée monte d'une hauteur de champ en grandissant
 * depuis son coin ; une bulle reçue s'ouvre depuis l'avatar, dont la tête sort par le bas. Quand les « … » laissent
 * place au texte, la bulle refait un petit « pop ».
 */
function useEntrance(enter: MessageBubbleProps['enter'], typing: boolean) {
  const reduced = useReducedMotion();
  const row = useSharedValue(enter ? 0 : 1);
  const head = useSharedValue(enter === 'receive' ? 0 : 1);
  const pop = useSharedValue(1);
  const wasTyping = useRef(typing);
  useEffect(() => {
    if (!enter) return;
    if (reduced) {
      head.value = 1;
      row.value = fadeTo(1, motion.fast);
      return;
    }
    if (enter === 'send') {
      row.value = withSpring(1, { damping: 16, stiffness: 210, mass: 0.8 });
      return;
    }
    head.value = withSpring(1, springs.plush);
    row.value = withDelay(70, withSpring(1, springs.pop));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (wasTyping.current && !typing && !reduced) {
      pop.value = withSequence(withTiming(0.86, { duration: 0 }), withSpring(1, springs.pop));
    }
    wasTyping.current = typing;
  }, [typing, reduced, pop]);
  return {
    row: useAnimatedStyle(() => {
      const moving = enter === 'send' && !reduced;
      const opacity = reduced ? row.value : Math.min(1, row.value * (moving ? 2.5 : 3));
      return { opacity, transform: [{ translateY: moving ? (1 - row.value) * 64 : 0 }] };
    }),
    avatar: useAnimatedStyle(() => {
      const k = enter === 'receive' && !reduced ? 1 - head.value : 0;
      return {
        opacity: 1 - Math.max(0, k * 3 - 2),
        transform: [{ translateY: k * 22 }, { scale: 1 - 0.5 * k }],
      };
    }),
    bubble: useAnimatedStyle(() => {
      const base =
        enter && !reduced ? (enter === 'send' ? 0.82 + 0.18 * row.value : 0.4 + 0.6 * row.value) : 1;
      return { transform: [{ scale: base * pop.value }] };
    }),
  };
}

const styles = themed(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    maxWidth: '86%',
    alignSelf: 'flex-start',
  },
  rowMine: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  avatarSlot: { width: AVATAR },
  petSlot: { width: 56 },
  // `linear-gradient(140deg, #FF8FC6, #8D5CF6)` (le flou de 1,5 px de la maquette est omis).
  hiddenFace: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 },
  column: { flexShrink: 1, minWidth: 0 },
  who: { marginBottom: 3, marginLeft: space.xs },
  // W-C5 : bulles de 22 pt de rayon, 12 × 16 de marge, texte de 16 (interligne 1,35).
  bubble: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 22 },
  bodyText: { lineHeight: 22 },
  petText: { lineHeight: 18, textTransform: 'none' },
  other: { backgroundColor: color.panel },
  mine: { backgroundColor: color.accent },
  petBubble: {
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: veil.glass,
    borderBottomLeftRadius: 6,
    overflow: 'hidden',
  },
  photo: { width: 200, height: 250, borderRadius: radius.md + 2, backgroundColor: color.card },
  locked: {
    width: 200,
    height: 150,
    borderRadius: radius.md + 2,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: veil.glassStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    padding: space.md,
  },
  typing: { paddingVertical: space.sm + 3 },
  unconfirmed: { opacity: 0.72 },
  state: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: space.xs,
    marginTop: space.xs,
    marginRight: space.xs,
  },
  guardLock: { position: 'absolute', left: space.md, top: space.sm + 4 },
  // Les bulles grandissent depuis leur coin pointu (vers le champ pour moi, vers l'avatar pour l'autre).
  originMine: { transformOrigin: '100% 100%' },
  originOther: { transformOrigin: '0% 100%' },
  mineRadius: { borderBottomRightRadius: 6 },
  otherRadius: { borderBottomLeftRadius: 6 },
  pill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    maxWidth: '90%',
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: veil.hairline,
  },
  // Sans `flexShrink`, sur iPhone, le texte d'une rangée garde sa largeur d'une ligne et déborde de la pastille.
  pillText: { flexShrink: 1 },
  eventPill: { backgroundColor: veil.glass, borderWidth: 1, borderColor: veil.glassStrong },
}));
