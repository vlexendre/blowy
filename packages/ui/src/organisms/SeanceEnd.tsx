import type { FaceVisibility, Species } from '@blowy/domain';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '../atoms/Avatar';
import { AnimatedMascot } from '../molecules/AnimatedMascot';
import { Button } from '../atoms/Button';
import { Icon } from '../atoms/Icon';
import { IconButton } from '../atoms/IconButton';
import { Panel } from '../atoms/Panel';
import { PetImage } from '../atoms/PetImage';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { useAccessibilityFocus } from '../lib/a11y';
import { layout } from '../lib/styles';
import { Appear } from '../motion/Appear';
import { CountUp } from '../motion/CountUp';
import type { MascotMoment, MascotSource } from '../motion/mascot';
import { color, radius, space, speciesGradient, themed } from '../theme';
import type { PetLook } from '../types';

export interface StreakRiseProps {
  /** La série après la séance. */
  count: number;
  /** D'où le chiffre défile (la série d'avant) ; égal à `count` : rien ne bouge. */
  from: number;
  /** « jours d’affilée ». */
  unit: string;
  accessibilityLabel: string;
}

/**
 * La série en une ligne, au-dessus de la personne du jour (fin de séance) : la flamme, le chiffre qui défile d'un cran,
 * « jours d'affilée ». Discrète : la fête n'a lieu qu'aux paliers (`StreakTier`). Animations réduites : rien ne bouge.
 */
export function StreakRise({ count, from, unit, accessibilityLabel }: StreakRiseProps) {
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={accessibilityLabel} style={[layout.row, styles.rise]}>
      <Icon name="flamme" size={22} />
      <CountUp value={count} from={from} variant="bodyHeavy" size={17} />
      <Text variant="bodyHeavy" size={17} muted style={layout.shrink}>
        {unit}
      </Text>
    </View>
  );
}

export interface RevelationCardProps {
  /** « Ce que Nino a appris ». */
  kicker: string;
  /** La phrase sur toi (« Toi, tu laisses de la place à l'imprévu. »). */
  title: string;
  text?: string | null;
  species: Species;
  /** Minimoa animé réglé par l'API, à la place de l'image ; absent : l'image. */
  mascot?: MascotSource | null;
  /** Moment joué à chaque nouvelle `mascotKey` (il applaudit à l'arrivée). */
  mascotMoment?: MascotMoment | null;
  mascotKey?: number;
  /** Nom du minimoa, lu par le lecteur d'écran sur le minimoa animé. */
  name?: string;
  /**
   * `accent` : scène du minimoa (seul élément fort de l'écran) ; `quiet` : sur le fond, quand l'écran a déjà son
   * bouton principal (fin de séance : « Dire bonjour »). Défaut `accent`.
   */
  tone?: 'accent' | 'quiet';
}

/** La révélation de fin de séance : la scène du minimoa (sa couleur), une phrase sur toi, le minimoa qui dépasse en bas à droite. */
export function RevelationCard({ kicker, title, text, species, mascot, mascotMoment, mascotKey, name, tone = 'accent' }: RevelationCardProps) {
  const quiet = tone === 'quiet';
  const ink = quiet ? undefined : color.scene;
  return (
    <Appear distance={16} delay={quiet ? 250 : 0}>
      <Panel gradient={quiet ? 'night' : speciesGradient[species]} radius={radius.scene} padding="lg" overflow style={[styles.revelation, quiet ? styles.revelationQuiet : null]}>
        <View accessible style={styles.revelationText}>
          <Text variant="label" color={ink} muted={quiet}>
            {kicker}
          </Text>
          <Text variant="bodyHeavy" size={22} color={ink} style={styles.revelationTitle}>
            {title}
          </Text>
          {text ? (
            <Text variant="bodyBold" size={14} color={ink}>
              {text}
            </Text>
          ) : null}
        </View>
        <View pointerEvents="none" style={styles.revelationPet}>
          {mascot ? (
            <AnimatedMascot
              source={mascot}
              size={128}
              moment={mascotMoment}
              momentKey={mascotKey}
              accessibilityLabel={name}
              fallback={<PetImage species={species} mood="joie" size={112} />}
            />
          ) : (
            <PetImage species={species} mood="joie" size={112} />
          )}
        </View>
      </Panel>
    </Appear>
  );
}

export interface PersonOfDayCardProps {
  /** « Ta personne du jour ». */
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
        <View style={[layout.row, styles.top]}>
          <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={p.kicker} style={layout.shrink}>
            <Text variant="label" color={color.accent}>
              {p.kicker}
            </Text>
          </View>
          {p.onClose ? <IconButton glyph="close" label={p.closeLabel ?? ''} variant="plain" size={32} onPress={p.onClose} /> : null}
        </View>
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

export interface CheminEmptyCardProps {
  title: string;
  text: string;
  species: Species;
  actionLabel?: string | null;
  onAction?: () => void;
  /** Seconde action, discrète (« Choisir ma ville »). */
  secondaryLabel?: string | null;
  onSecondary?: () => void;
  /** Vrai : VoiceOver se pose sur le titre (premier bloc de l'écran). */
  focusTitle?: boolean;
}

/** Personne à présenter aujourd'hui : l'état honnête (le serveur dit pourquoi) et l'action utile. */
export function CheminEmptyCard({ title, text, species, actionLabel, onAction, secondaryLabel, onSecondary, focusTitle = false }: CheminEmptyCardProps) {
  const titleRef = useAccessibilityFocus(focusTitle);
  return (
    <Appear delay={150} distance={16}>
      <Panel gradient="violet" radius={28} padding="lg" overflow style={styles.empty}>
        <View style={styles.emptyText}>
          <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={title}>
            <Text variant="bodyHeavy" size={22}>
              {title}
            </Text>
          </View>
          <Text size={15}>{text}</Text>
        </View>
        <View pointerEvents="none" style={styles.emptyPet}>
          <PetImage species={species} mood="surpris" size={96} />
        </View>
        {actionLabel && onAction ? <Button label={actionLabel} variant="white" size="md" onPress={onAction} block /> : null}
        {secondaryLabel && onSecondary ? <Button label={secondaryLabel} variant="glass" size="md" onPress={onSecondary} block /> : null}
      </Panel>
    </Appear>
  );
}

const styles = themed(() => ({
  rise: { gap: space.sm, flexWrap: 'wrap', minHeight: 28 },
  revelation: { minHeight: 150 },
  revelationQuiet: { borderWidth: 1, borderColor: color.line },
  revelationText: { maxWidth: '70%', gap: space.xs + 2 },
  revelationTitle: { lineHeight: 27 },
  revelationPet: { position: 'absolute', right: -6, bottom: -10 },
  card: { borderRadius: radius.lg, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line, padding: space.lg, gap: space.md },
  body: { gap: space.md },
  top: { justifyContent: 'space-between', alignItems: 'center', gap: space.sm, minHeight: 20 },
  who: { gap: space.md },
  together: { gap: space.sm },
  point: { borderRadius: radius.pill, backgroundColor: color.card, paddingHorizontal: space.md, paddingVertical: 6 },
  opener: { borderRadius: radius.md, backgroundColor: color.card, paddingHorizontal: space.md, paddingVertical: space.sm + 2 },
  actions: { gap: space.sm },
  empty: { gap: space.md, minHeight: 200 },
  emptyText: { maxWidth: '72%', gap: space.sm },
  emptyPet: { position: 'absolute', right: -4, top: 14 },
}));
