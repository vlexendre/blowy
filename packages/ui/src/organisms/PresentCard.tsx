import type { Species } from '@blowy/domain';
import { View } from 'react-native';

import { Avatar } from '../atoms/Avatar';
import { Glyph } from '../atoms/Glyph';
import { Objet } from '../atoms/Objet';
import type { ObjetName } from '../assets/objets';
import { PetsPeek } from '../atoms/PetsPeek';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { InkProvider } from '../lib/ink';
import { radius, shadow, theme, themed } from '../theme';
import type { PersonLook } from '../types';

export interface PresentCardProps {
  /** « Ta personne du jour ». */
  kicker: string;
  /** « Nino te présente Nora. » */
  title: string;
  /** Une ligne grise (« Vous écoutez d’abord, tous les deux. »). */
  line?: string | null;
  person: Pick<PersonLook, 'avatarUrl' | 'face' | 'pet' | 'displayName'>;
  onPress: () => void;
  accessibilityLabel: string;
}

/**
 * « Nino te présente … » (passe « chaleur ») : carte lilas pastel, la photo très floue faite par le serveur (disque
 * 56 pt), le minimoa de la personne qui passe la tête au-dessus du bord ; toute la carte ouvre la présentation.
 */
export function PresentCard({ kicker, title, line, person, onPress, accessibilityLabel }: PresentCardProps) {
  return (
    <View style={styles.wrap}>
      {/* Convention unique : les minimoas passent la tête derrière la carte (comme les tablées). */}
      <View style={styles.peek} pointerEvents="none">
        <PetsPeek species={[person.pet.species as Species]} size={44} />
      </View>
      <InkProvider value={theme.pastel.encre} mute={theme.pastel.texte2} trait={theme.pastel.trait}>
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} scaleTo={0.98} style={[styles.card, { backgroundColor: theme.pastel.lilas }]}>
          <Avatar size={56} uri={person.avatarUrl} face={person.face} pet={person.pet} name={person.displayName} />
          <View style={styles.body}>
            <Text size={14} muted numberOfLines={1}>
              {kicker}
            </Text>
            <Text variant="bodyBold" size={17}>
              {title}
            </Text>
            {line ? (
              <Text size={15} muted numberOfLines={2}>
                {line}
              </Text>
            ) : null}
          </View>
          <Glyph name="chevron" size={16} color={theme.pastel.texte2} />
        </Pressable>
      </InkProvider>
    </View>
  );
}

export interface ReasonRowProps {
  /** Objet réel (seulement s'il est défini par le contenu, jamais au hasard). */
  objet?: ObjetName;
  /** Teinte pastel (jeton `pastel`). */
  tint: 'bar' | 'cafe' | 'restaurant' | 'bistrot' | 'parc' | 'cinema' | 'musee' | 'marche' | 'jeux' | 'lilas';
  kicker?: string | null;
  text: string;
}

/** Une raison de la rencontre (« Pourquoi Nino vous rapproche ») : objet réel, surtitre, une phrase, sur un pastel. */
export function ReasonRow({ objet, tint, kicker, text }: ReasonRowProps) {
  return (
    <InkProvider value={theme.pastel.encre} mute={theme.pastel.texte2} trait={theme.pastel.trait}>
      <View style={[styles.reason, { backgroundColor: theme.pastel[tint] }]} accessible accessibilityLabel={kicker ? `${kicker}. ${text}` : text}>
        {objet ? <Objet name={objet} size={48} /> : null}
        <View style={styles.body}>
          {kicker ? (
            <Text size={14} muted>
              {kicker}
            </Text>
          ) : null}
          <Text variant="bodyBold" size={17}>
            {text}
          </Text>
        </View>
      </View>
    </InkProvider>
  );
}

export interface PresentHeroProps {
  person: Pick<PersonLook, 'avatarUrl' | 'face' | 'pet' | 'displayName'>;
  /** Ton minimoa, à gauche ; le sien, à droite. */
  mine: Species;
  /** Ligne grise sous le prénom (« Par Sasha, pote de pote », « Près de chez toi »). */
  line?: string | null;
}

/** En-tête de V7-Presente : carte lilas, photo floue 100 pt à cheval sur son bord, les deux minimoas qui débordent. */
export function PresentHero({ person, mine, line }: PresentHeroProps) {
  return (
    <View style={styles.heroWrap}>
      <View style={[styles.side, styles.left]}>
        <PetsPeek species={[mine]} size={72} />
      </View>
      <View style={[styles.side, styles.right]}>
        <PetsPeek species={[person.pet.species as Species]} size={72} />
      </View>
      <InkProvider value={theme.pastel.encre} mute={theme.pastel.texte2} trait={theme.pastel.trait}>
        <View style={[styles.hero, { backgroundColor: theme.pastel.lilas }]}>
          <View style={[styles.heroAvatar, { borderColor: theme.pastel.lilas }]}>
            <Avatar size={100} uri={person.avatarUrl} face={person.face} pet={person.pet} name={person.displayName} />
          </View>
          <Text variant="bodyBold" size={24} center accessibilityRole="header">
            {person.displayName}
          </Text>
          {line ? (
            <Text size={16} muted center>
              {line}
            </Text>
          ) : null}
        </View>
      </InkProvider>
    </View>
  );
}

const styles = themed(() => ({
  heroWrap: { marginTop: 56 },
  side: { position: 'absolute', top: 0, width: 80, height: 0 },
  left: { left: 4 },
  right: { right: 24 },
  hero: { alignItems: 'center', gap: 4, paddingTop: 62, paddingBottom: 22, paddingHorizontal: 16, borderRadius: radius.scene },
  heroAvatar: { position: 'absolute', top: -54, borderWidth: 6, borderRadius: 60 },
  wrap: { marginTop: 26 },
  peek: { position: 'absolute', top: 0, right: 70, width: 60, height: 0 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingRight: 16, minHeight: 80, borderRadius: radius.card, ...shadow.card },
  body: { flex: 1, gap: 2 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingRight: 16, minHeight: 64, borderRadius: radius.card },
}));
