import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LinkWarmth } from '@blowy/domain';
import { Badge } from '../atoms/Badge';
import { Chip } from '../atoms/Chip';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { Avatar } from '../atoms/Avatar';
import { LevelPill } from '../molecules/LevelPill';
import { LinkMoodIcon } from '../molecules/LinkMoodIcon';
import { StreakPill } from '../molecules/StreakPill';
import { layout } from '../lib/styles';
import { color, extra, radius, space, theme, veil, themed } from '../theme';
import type { LinkLook } from '../types';

export interface LinkRowProps {
  /** Le lien (objet `Link` du contrat accepté tel quel). */
  link: LinkLook;
  /** Heure ou jour du dernier message, déjà formaté (« 21:04 », « hier »). */
  timeLabel?: string;
  /** Texte de la pastille de niveau (« niv. 3 »). */
  /** Puce de niveau (V6) ; absente en V7-Chats. */
  levelLabel?: string;
  /** Préfixe coloré de l'aperçu (« nino : »). */
  previewAuthor?: string;
  /** Ignoré en V7 : l'auteur s'écrit à l'encre (contraste). Gardé pour les anciens appels. */
  previewAuthorColor?: string;
  /** Aperçu quand aucun message n'existe encore. */
  emptyPreview?: string;
  /**
   * L'état du lien quand il demande un peu d'attention (ADA-2027 item 27) : « Un mot lui ferait plaisir » (`moment`),
   * « Lien endormi » (`endormi`). Une ligne sous l'aperçu, avec le pictogramme de l'état ; jamais de chiffre.
   */
  mood?: { warmth: LinkWarmth; label: string };
  /** Puce à côté du nom (« nouveau »). */
  newLabel?: string;
  /** Série du lien (jours d'affilée où les deux se sont écrit) : pastille à flamme, absente à 0. */
  streak?: number;
  /** Unité de la série (« j »). */
  streakUnit?: string;
  /** Puce discrète sous l'aperçu (« Présentée par Nino hier »), pour un lien tout neuf. */
  noteLabel?: string;
  /** Puce « à toi » : l'autre a écrit aujourd'hui, pas toi. */
  turnLabel?: string;
  /** Lien mis en avant (pastille de niveau jaune). Défaut : s'il y a des non-lus. */
  highlight?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
}

/** Ligne de la liste des chats : les deux pets, le nom, l'aperçu, l'état du lien, le niveau, la série, les non-lus. */
export const LinkRow = memo(function LinkRow({
  link,
  timeLabel,
  levelLabel,
  previewAuthor,
  emptyPreview,
  mood,
  newLabel,
  streak = 0,
  streakUnit,
  turnLabel,
  noteLabel,
  highlight,
  onPress,
  onLongPress,
  accessibilityLabel,
}: LinkRowProps) {
  const { other, myPet } = link;
  const unread = link.unread;
  const preview = link.lastMessage?.preview ?? emptyPreview ?? '';
  const a11y =
    accessibilityLabel ??
    [other.displayName, newLabel, preview, timeLabel, mood?.label, turnLabel, noteLabel, levelLabel].filter(Boolean).join(', ');
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      scaleTo={0.98}
      dimTo={0.85}
      accessibilityLabel={a11y}
      style={[layout.row, styles.row, highlight ? [styles.lilac, { backgroundColor: theme.pastel.lilas }] : null]}
    >
      {/* Un seul portrait de 56 pt (V7-Chats) : la personne, son minimoa en médaillon si son visage est flou. */}
      <Avatar size={56} uri={other.avatarUrl} face={other.face} pet={other.pet} name={other.displayName} />
      <View style={[layout.grow, styles.body]}>
        <View style={[layout.row, layout.gapSm]}>
          <Text variant="bodyHeavy" size={17} numberOfLines={1} style={layout.shrink}>
            {other.displayName}
          </Text>
          {newLabel ? <Chip label={newLabel} tone="coral" size="sm" /> : null}
          {timeLabel ? (
            <Text variant="bodyBold" size={12} muted style={styles.time}>
              {timeLabel}
            </Text>
          ) : null}
        </View>
        <View style={[layout.row, layout.gapSm]}>
          <Text
            variant={unread ? 'bodyBold' : 'body'}
            size={14}
            numberOfLines={2}
            color={unread ? color.white : extra.preview}
            style={layout.grow}
          >
            {previewAuthor ? (
              <Text variant="bodyBold" size={14} color={color.white}>
                {previewAuthor}
              </Text>
            ) : null}
            {/* L'espace ouvre la suite plutôt que de finir le nom en couleur (voir `lib/runs`). */}
            {previewAuthor ? ` ${preview}` : preview}
          </Text>
          <Badge count={unread} tone="accent" />
        </View>
        {/* « Rencontrés grâce à Nino », « Rencontrés au plan de jeudi » : une ligne grise (V7-Chats). */}
        {noteLabel ? (
          <Text size={14} muted numberOfLines={1}>
            {noteLabel}
          </Text>
        ) : null}
        {mood ? (
          <View style={[layout.row, styles.mood]}>
            <LinkMoodIcon warmth={mood.warmth} size={15} color={extra.preview} />
            <Text variant="body" size={13} color={extra.preview} style={layout.shrink}>
              {mood.label}
            </Text>
          </View>
        ) : null}
        <View style={[layout.row, layout.gapSm, styles.meta]}>
          {levelLabel ? <LevelPill label={levelLabel} tone={(highlight ?? unread > 0) ? 'accent' : 'glass'} size="sm" /> : null}
          {streak > 0 && streakUnit ? <StreakPill count={streak} label={streakUnit} style={styles.streak} /> : null}
          {/* « À toi » : pastille d’encre (blanche en sombre). */}
          {turnLabel ? <Chip label={turnLabel} tone="accent" size="sm" /> : null}

        </View>
      </View>
    </Pressable>
  );
});

const styles = themed(() => ({
  lilac: { borderRadius: radius.card, marginHorizontal: -10, paddingHorizontal: 10, borderBottomWidth: 0 },
  row: {
    gap: space.md,
    paddingVertical: space.md - 1,
    paddingHorizontal: space.xs,
    minHeight: 72,
    borderBottomWidth: 1,
    borderBottomColor: veil.hairline,
  },
  time: { marginLeft: 'auto' },
  body: { gap: 3 },
  mood: { gap: space.xs, alignItems: 'center' },
  // Niveau, série et « À toi » : sur deux lignes plutôt qu'une puce coupée au bord (langues plus longues).
  meta: { marginTop: 2, flexWrap: 'wrap', rowGap: space.xs },
  // Même hauteur que les autres pastilles de la ligne.
  streak: { height: 24, paddingHorizontal: space.sm },
}));
