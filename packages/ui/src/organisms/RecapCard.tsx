import type { Species } from '@blowy/domain';
import type { ComponentRef, Ref } from 'react';
import { ScrollView, View } from 'react-native';

import { DressedPet } from '../atoms/DressedPet';
import { Panel } from '../atoms/Panel';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { captureOnly } from '../lib/styles';
import { color, type GradientName, radius, SCENE_INK, themed } from '../theme';
import { STORY_SIZE } from './StoryCard';

export interface RecapCardProps {
  ref?: Ref<ComponentRef<typeof View>>;
  /** Fond : une couleur de minimoa (encre sombre dessus) ou `ink` (l'encre, texte clair). */
  tone: 'coral' | 'orange' | 'rose' | 'lavande' | 'ink';
  /** Grand titre en capitales, deux lignes (« LE MARAIS\nEN MARS »). */
  title: string;
  /** Lignes dessous (« Dont 61 % avec quelque chose à manger. »). */
  lines?: readonly string[];
  /** Étiquette claire (le titre du mois). */
  label?: string | null;
  /** Le minimoa de la personne (carte de couverture). */
  species?: Species | null;
  /** Pied (« minimoa.app ») sur la dernière carte. */
  footer?: string | null;
  /** Largeur à l'écran ; la carte garde 9:16 et ses proportions (capturée à 360 × 640, soit 1080 × 1920). */
  width?: number;
  offscreen?: boolean;
  accessibilityLabel?: string;
}

/**
 * Une carte du « mois du quartier » (V7-Recap, 9:16) : chiffres du quartier agrégés, jamais une personne. Zones libres
 * de texte des stories : 84 pt en haut, 114 pt en bas (à 360 de large). Droite, sans dégradé décoratif.
 */
export function RecapCard({ ref, tone, title, lines = [], label, species, footer, width = STORY_SIZE.width, offscreen, accessibilityLabel }: RecapCardProps) {
  const k = width / STORY_SIZE.width;
  const ink = tone === 'ink' ? color.pure : SCENE_INK;
  const gradient: GradientName = tone === 'ink' ? 'night' : tone;
  const card = (
    <View
      ref={ref}
      collapsable={false}
      accessible={!offscreen}
      accessibilityLabel={accessibilityLabel}
      style={[styles.card, { width, height: width * (16 / 9), borderRadius: offscreen ? 0 : radius.card * k }]}
    >
      <Panel gradient={gradient} radius={0} padding="none" ink={ink} style={[styles.fill, tone === 'ink' && styles.ink, { paddingTop: 96 * k, paddingHorizontal: 26 * k, gap: 14 * k }]}>
        <Title text={title} size={40 * k} color={ink} />
        {label ? (
          <View style={[styles.label, { paddingHorizontal: 14 * k, paddingVertical: 10 * k, borderRadius: 12 * k }]}>
            <Text variant="bodyBold" size={20 * k} color={SCENE_INK}>
              {label}
            </Text>
          </View>
        ) : null}
        {lines.map((l) => (
          <Text key={l} variant="bodyBold" size={19 * k} color={ink}>
            {l}
          </Text>
        ))}
        {species ? (
          <View style={[styles.pet, { bottom: 116 * k }]}>
            <DressedPet species={species} outfit={null} pose="joie" size={200 * k} />
          </View>
        ) : null}
        {footer ? (
          <Text variant="bodyBold" size={16 * k} color={ink} center style={[styles.footer, { bottom: 120 * k }]}>
            {footer}
          </Text>
        ) : null}
      </Panel>
    </View>
  );
  return offscreen ? (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={captureOnly.host}>
      {card}
    </View>
  ) : (
    card
  );
}

const styles = themed(() => ({
  card: { overflow: 'hidden' },
  fill: { flex: 1 },
  ink: { backgroundColor: SCENE_INK },
  label: { alignSelf: 'flex-start', backgroundColor: color.pure },
  pet: { position: 'absolute', right: 0, left: 0, alignItems: 'center' },
  footer: { position: 'absolute', left: 0, right: 0 },
}));

export interface RecapPagerProps {
  cards: readonly (Omit<RecapCardProps, 'width' | 'ref' | 'offscreen'> & { key: string })[];
  width: number;
  onIndex: (index: number) => void;
}

/** Les cartes du mois côte à côte, une par page (aimantées) ; chacune lue par VoiceOver. */
export function RecapPager({ cards, width, onIndex }: RecapPagerProps) {
  const step = width + 12;
  return (
    <ScrollView
      horizontal
      snapToInterval={step}
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={pager.row}
      onMomentumScrollEnd={(e) => onIndex(Math.round(e.nativeEvent.contentOffset.x / step))}
    >
      {cards.map(({ key, ...c }) => (
        <RecapCard key={key} {...c} width={width} />
      ))}
    </ScrollView>
  );
}

const pager = themed(() => ({ row: { gap: 12 } }));
