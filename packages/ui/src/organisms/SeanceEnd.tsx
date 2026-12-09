import type { Outfit, Species } from '@blowy/domain';
import { Platform, View } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { RENDER_RATIO } from '../assets/pets';
import { Avatar } from '../atoms/Avatar';
import { DressedPet, dressedHeadroom } from '../atoms/DressedPet';
import { Objet } from '../atoms/Objet';
import { Title } from '../atoms/Title';
import { AnimatedMascot } from '../molecules/AnimatedMascot';
import { Button } from '../atoms/Button';
import { IconButton } from '../atoms/IconButton';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { useAccessibilityFocus } from '../lib/a11y';
import { layout } from '../lib/styles';
import { Appear } from '../motion/Appear';
import type { MascotMoment, MascotSource } from '../motion/mascot';
import { color, shadow, space, themed, veil } from '../theme';

const styles = themed(() => ({
  endHead: { gap: 8, paddingTop: 16 },
  endTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48 },
  endLine: { lineHeight: 20, marginTop: -2 },
  // Hauteur réelle du minimoa en pied (toile 900 × 1000) : ses pieds ne sont jamais rognés.
  endHost: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: Math.round(END_HOST / RENDER_RATIO) },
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

/** Largeur du minimoa de la fin de séance (96 pt). */
const END_HOST = 96;

export interface SeanceEndHeadProps {
  /** Le titre de la fin (« CE SOIR, POUR TOI », « RIEN CE SOIR, POUR L’INSTANT »), en capitales. */
  title: string;
  /** L'objet réel qui flotte à droite du titre (étoile, nuage, cotillon). */
  objet?: ObjetName | null;
  /** Sous le titre, une ligne (« Nino te prévient si un plan arrive. »). */
  line?: string | null;
  species: Species;
  /** Sa tenue (le minimoa en pied, habillé). */
  outfit?: Outfit | null;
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
export function SeanceEndHead({ title, objet, line, species, outfit, bubble, mascot, mascotMoment, mascotKey, name, focusTitle = false }: SeanceEndHeadProps) {
  const titleRef = useAccessibilityFocus(focusTitle);
  // Place du couvre-chef (et de la respiration) réservée au-dessus du minimoa : il ne couvre pas la ligne d'au-dessus.
  const room = dressedHeadroom(species, outfit ?? null, END_HOST, 'joie', true);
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
        <View style={{ paddingTop: room }}>
          <AnimatedMascot source={mascot} size={END_HOST} moment={mascotMoment} momentKey={mascotKey} accessibilityLabel={name} fallback={<DressedPet species={species} outfit={outfit ?? null} pose="joie" size={END_HOST} animated />} />
        </View>
        {bubble ? (
          <Appear delay={200} distance={8} style={[styles.endBubbleWrap, { paddingTop: room }]}>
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
