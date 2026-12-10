import type { Species } from '@blowy/domain';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '../atoms/Avatar';
import { Glyph } from '../atoms/Glyph';
import { PetBadge } from '../atoms/PetBadge';
import { PetImage } from '../atoms/PetImage';
import { Pressable } from '../atoms/Pressable';
import { RichText } from '../atoms/RichText';
import { Text } from '../atoms/Text';
import { InkProvider } from '../lib/ink';
import { color, inner, petTint, radius, shadow, theme, themed } from '../theme';
import type { PetLook } from '../types';

export interface ATurnCardProps {
  /** La personne : photo nette (lien noué), son minimoa (la scène prend sa couleur, son médaillon). */
  name: string;
  avatarUrl: string | null;
  theirPet: PetLook;
  /** Ton minimoa : il passe la tête par-dessus le bord et parle dans la bulle. */
  mySpecies: Species;
  /** « Inès t’a répondu. À toi ! » */
  bubble: string;
  /** « 21 h 04 ». */
  time?: string | null;
  /** « 2 messages » (en gras devant le message), si plusieurs non lus. */
  lead?: string | null;
  /** Le dernier message, 2 lignes au plus. */
  message: string;
  /** « Rencontrés grâce à Nino ». */
  provenance?: string | null;
  /** « Répondre » : bouton visuel ; toute la carte est le seul élément touchable. */
  replyLabel: string;
  onPress: () => void;
  /** Libellé composé lu par VoiceOver (le reste de la carte est caché au lecteur). */
  accessibilityLabel: string;
}

const PAD = 12;

/**
 * Carte « À toi » (V7-Chats, maquette 1796901770-b105) : le lien où c'est ton tour, sur la scène de l'espèce du
 * minimoa de la personne ; ton minimoa (buste qui salue) dépasse du bord haut à droite, coupé net au bord (il est
 * derrière), respiration coupée par « Réduire les animations ». Rayons : carte 22, marge 12, bouton 10.
 */
export function ATurnCard({ name, avatarUrl, theirPet, mySpecies, bubble, time, lead, message, provenance, replyLabel, onPress, accessibilityLabel }: ATurnCardProps) {
  const t = theme.aToi;
  const sc = t.scene[theirPet.species as keyof typeof t.scene] ?? t.scene.suzie;
  return (
    <View style={styles.wrap}>
      <View style={styles.pet} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <PetImage species={mySpecies} mood="salut" size={100} animation="breathe" />
      </View>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} scaleTo={0.98} style={[styles.card, { borderColor: t.bord }]}>
        <LinearGradient colors={[sc.from, sc.to]} style={[StyleSheet.absoluteFill, styles.fill]} />
        <InkProvider value={t.encre} mute={sc.texte2}>
          <View style={styles.head} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View>
              <View style={styles.ring}>
                <Avatar size={56} uri={avatarUrl} face="clear" name={name} />
              </View>
              <View style={styles.medal}>
                <PetBadge species={theirPet.species} outfit={theirPet.outfit} size={24} background={petTint[theirPet.species]} ring={color.pure} />
              </View>
            </View>
            <View style={styles.who}>
              <Text variant="bodyBold" size={20} numberOfLines={1}>
                {name}
              </Text>
              {time ? (
                <Text variant="bodyBold" size={13} muted numberOfLines={1}>
                  {time}
                </Text>
              ) : null}
            </View>
            <View style={[styles.bubble, { backgroundColor: t.plein }]}>
              <View style={[styles.tail, { borderBottomColor: t.plein }]} />
              <Text variant="bodyBold" size={15} color={t.pleinTexte}>
                {bubble}
              </Text>
            </View>
          </View>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <RichText
              size={15}
              numberOfLines={2}
              runs={[...(lead ? [{ text: lead, variant: 'bodyBold' as const }, { text: ' · ' }] : []), { text: message }]}
            />
          </View>
          <View style={styles.foot} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text size={13} muted style={styles.grow} numberOfLines={2}>
              {provenance ?? ''}
            </Text>
            <View style={[styles.button, { backgroundColor: t.plein }]}>
              <Glyph name="chat" size={18} color={t.pleinTexte} />
              <Text variant="bodyBold" size={16} color={t.pleinTexte}>
                {replyLabel}
              </Text>
            </View>
          </View>
        </InkProvider>
      </Pressable>
    </View>
  );
}

const styles = themed(() => ({
  wrap: { marginTop: 24 },
  // Le buste coupé net au bord de la carte : une fenêtre de 80 pt de haut juste au-dessus.
  pet: { position: 'absolute', top: -80, right: 20, width: 100, height: 80, overflow: 'hidden', zIndex: 0 },
  card: { padding: PAD, gap: 8, borderRadius: radius.card, borderWidth: 1, overflow: 'hidden', ...shadow.card },
  fill: { borderRadius: radius.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  ring: { borderRadius: 30, borderWidth: 2, borderColor: color.pure },
  medal: { position: 'absolute', right: -4, bottom: -4 },
  // Le prénom n'est jamais coupé : la bulle passe à la ligne plutôt.
  who: { flexShrink: 0, maxWidth: '45%' },
  bubble: { marginLeft: 'auto', alignSelf: 'flex-start', flexShrink: 1, minWidth: 0, maxWidth: 212, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  tail: { position: 'absolute', top: -7, right: 44, width: 0, height: 0, borderLeftWidth: 12, borderLeftColor: 'transparent', borderBottomWidth: 8 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  grow: { flexShrink: 1 },
  button: { height: 44, paddingLeft: 14, paddingRight: 18, borderRadius: inner(radius.card, PAD), flexDirection: 'row', alignItems: 'center', gap: 8 },
}));
