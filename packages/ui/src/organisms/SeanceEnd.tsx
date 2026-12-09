import type { FaceVisibility, Species } from '@blowy/domain';
import type { ReactNode } from 'react';
import { Platform, View } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { Avatar } from '../atoms/Avatar';
import { Objet } from '../atoms/Objet';
import { Title } from '../atoms/Title';
import { AnimatedMascot } from '../molecules/AnimatedMascot';
import { Button } from '../atoms/Button';
import { IconButton } from '../atoms/IconButton';
import { PetImage } from '../atoms/PetImage';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { useAccessibilityFocus } from '../lib/a11y';
import { layout } from '../lib/styles';
import { Appear } from '../motion/Appear';
import type { MascotMoment, MascotSource } from '../motion/mascot';
import { color, radius, shadow, space, themed, veil } from '../theme';
import type { PetLook } from '../types';

export interface PersonOfDayCardProps {
  /** « Ta personne du jour ». */
  /** Surtitre de la carte ; vide quand l'écran le dit déjà au-dessus (fin de séance V7). */
  kicker: string;
  person: { name: string; pet: PetLook; face: FaceVisibility; avatarUrl: string | null };
  /** Sous le prénom : ce que dit le minimoa en la présentant, ou d'où elle est (« dans ton quartier »). */
  line?: string | null;
  /** « Vous deux : » et ses points (2 ou 3). */
  togetherTitle: string;
  points: readonly string[];
  /** L'amorce (« Pour lui dire bonjour : « … » »). */
  opener?: string | null;
  helloLabel: string;
  /** Déjà salué : le bouton dit où on en est et ne fait plus rien. */
  helloDone?: boolean;
  helloLoading?: boolean;
  helloDisabled?: boolean;
  /** Pourquoi on ne peut pas saluer (plafond de signes), sous les boutons. */
  helloNote?: string | null;
  onHello: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Sous tout le reste (« Plus tard »). */
  footer?: ReactNode;
  /** Croix en haut à droite : fermer la carte. */
  onClose?: () => void;
  closeLabel?: string;
  /** Toucher la carte (hors boutons) : passer à la personne suivante, par exemple. */
  onPress?: () => void;
  pressLabel?: string;
  /** Vrai : VoiceOver se pose sur le titre de la carte (premier bloc de l'écran). */
  focusTitle?: boolean;
}

/**
 * « Ta personne du jour » (V6-GFin, V6-GCarte, V6-Pret) : son minimoa, son prénom, ce que vous avez en commun
 * (« Vous deux : »), une question pour lancer la conversation, « Dire bonjour » et une seconde action. Jamais ses
 * réponses une à une.
 */
export function PersonOfDayCard(p: PersonOfDayCardProps) {
  const titleRef = useAccessibilityFocus(!!p.focusTitle);
  return (
    <Appear delay={150} distance={16}>
      <View style={styles.card}>
        {p.kicker || p.onClose ? (
          <View style={[layout.row, styles.top]}>
            {p.kicker ? (
              <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={p.kicker} style={layout.shrink}>
                <Text variant="label" muted>
                  {p.kicker}
                </Text>
              </View>
            ) : null}
            {p.onClose ? <IconButton glyph="close" label={p.closeLabel ?? ''} variant="plain" size={32} onPress={p.onClose} /> : null}
          </View>
        ) : null}
        <Pressable
          onPress={p.onPress}
          disabled={!p.onPress}
          accessibilityRole={p.onPress ? 'button' : 'none'}
          accessibilityLabel={p.onPress ? p.pressLabel : undefined}
          scaleTo={0.98}
          style={styles.body}
        >
          <View style={[layout.row, styles.who]}>
            <Avatar size={60} pet={p.person.pet} face={p.person.face} uri={p.person.avatarUrl} name={p.person.name} />
            <View style={layout.shrink}>
              <Text variant="bodyHeavy" size={22}>
                {p.person.name}
              </Text>
              {p.line ? (
                <Text size={14} muted>
                  {p.line}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.together}>
            <Text variant="bodyHeavy" size={13} muted>
              {p.togetherTitle}
            </Text>
            <View style={layout.wrap}>
              {p.points.map((x) => (
                <View key={x} style={styles.point}>
                  <Text variant="bodyBold" size={14}>
                    {x}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </Pressable>
        {p.opener ? (
          <View style={styles.opener}>
            <Text size={14} muted>
              {p.opener}
            </Text>
          </View>
        ) : null}
        <View style={[layout.row, styles.actions]}>
          <Button
            label={p.helloLabel}
            size="md"
            variant={p.helloDone ? 'glass' : 'accent'}
            icon={p.helloDone ? 'check' : undefined}
            loading={p.helloLoading}
            disabled={p.helloDisabled || p.helloDone}
            onPress={p.onHello}
            style={layout.fill}
          />
          {p.secondaryLabel && p.onSecondary ? <Button label={p.secondaryLabel} size="md" variant="ghost" onPress={p.onSecondary} style={layout.fill} /> : null}
        </View>
        {p.helloNote ? (
          <Text size={14} muted>
            {p.helloNote}
          </Text>
        ) : null}
        {p.footer}
      </View>
    </Appear>
  );
}

const styles = themed(() => ({
  // Carte de la personne du jour : blanche à ombre douce (§9.13), rayon des cartes, pastilles sur la surface.
  card: { borderRadius: radius.card, backgroundColor: color.panel, padding: space.lg, gap: space.md, ...shadow.card },
  body: { gap: space.md },
  top: { justifyContent: 'space-between', alignItems: 'center', gap: space.sm, minHeight: 20 },
  who: { gap: space.md },
  together: { gap: space.sm },
  point: { borderRadius: radius.chip, backgroundColor: color.card, paddingHorizontal: space.md, paddingVertical: 6 },
  opener: { borderRadius: radius.field, backgroundColor: color.card, paddingHorizontal: space.md, paddingVertical: space.sm + 2 },
  actions: { gap: space.sm },
  endHead: { gap: 8, paddingTop: 16 },
  endTitleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, minHeight: 48 },
  endLine: { lineHeight: 20, marginTop: -2 },
  endHost: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 96 },
  endBubbleWrap: { flexShrink: 1 },
  endBubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    borderBottomLeftRadius: 14,
    backgroundColor: color.panel,
    borderWidth: 1,
    borderColor: veil.line,
    ...shadow.card,
  },
  endBubbleText: { lineHeight: 20 },
}));

export interface SeanceEndHeadProps {
  /** Le titre de la fin (« CE SOIR, POUR TOI », « RIEN CE SOIR, POUR L’INSTANT »), en capitales. */
  title: string;
  /** L'objet réel qui flotte à droite du titre (étoile, nuage, cotillon). */
  objet?: ObjetName | null;
  /** Sous le titre, une ligne (« Nino te prévient si un plan arrive. »). */
  line?: string | null;
  species: Species;
  /** Ce que le minimoa a retenu de la séance, dans sa bulle. */
  bubble?: string | null;
  mascot?: MascotSource | null;
  mascotMoment?: MascotMoment | null;
  mascotKey?: number;
  name?: string;
  /** Vrai : VoiceOver se pose sur le titre (premier bloc de l'écran). */
  focusTitle?: boolean;
}

/**
 * Haut de la fin de séance (V7-FinSeance) : le titre en capitales (24 pt) et son objet qui flotte, une ligne, puis le
 * minimoa (96 pt) et sa phrase dans une bulle. Ce qui suit (le plan, la personne) se pose dessous.
 */
export function SeanceEndHead({ title, objet, line, species, bubble, mascot, mascotMoment, mascotKey, name, focusTitle = false }: SeanceEndHeadProps) {
  const titleRef = useAccessibilityFocus(focusTitle);
  return (
    <View style={styles.endHead}>
      <View style={styles.endTitleRow}>
        {/* Le titre porte déjà le rôle d'en-tête (pas d'en-tête imbriqué sur le web). */}
        <View ref={titleRef} accessible={Platform.OS !== 'web'} accessibilityRole={Platform.OS === 'web' ? undefined : 'header'} accessibilityLabel={title} style={layout.shrink}>
          <Title text={title} size={40} />
        </View>
        {objet ? <Objet name={objet} size={48} float /> : null}
      </View>
      {line ? (
        <Text size={15} muted style={styles.endLine}>
          {line}
        </Text>
      ) : null}
      <View style={styles.endHost}>
        <AnimatedMascot source={mascot} size={96} moment={mascotMoment} momentKey={mascotKey} accessibilityLabel={name} fallback={<PetImage species={species} mood="joie" size={96} animation="breathe" />} />
        {bubble ? (
          <Appear delay={200} distance={8} style={styles.endBubbleWrap}>
            <View style={styles.endBubble}>
              <Text variant="bodyBold" size={15} style={styles.endBubbleText}>
                {bubble}
              </Text>
            </View>
          </Appear>
        ) : null}
      </View>
    </View>
  );
}
