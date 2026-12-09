import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

import { Panel } from '../atoms/Panel';
import { PetBadge } from '../atoms/PetBadge';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { captureOnly } from '../lib/styles';
import { color, petTint, radius, SCENE_INK, space, themed } from '../theme';
import type { PetLook } from '../types';
import { STORY_SIZE } from './StoryCard';

export interface SouvenirCardProps {
  ref?: Ref<ComponentRef<typeof View>>;
  /** « Jeudi 4 mars ». */
  date: string;
  title: string;
  /** Les minimoas de la tablée, par leur espèce (jamais un visage, un prénom ni un lieu). */
  pets: readonly PetLook[];
  /** « 6 inconnus, 1 table, 0 silence gênant (d’après Nino). » */
  line: string;
  /** Carte 9:16 à partager (capturée en 1080 × 1920), avec « minimoa.app » ; sinon la carte de l'écran. */
  story?: { url: string } | null;
  offscreen?: boolean;
  accessibilityLabel?: string;
}

/**
 * Souvenir d'un plan (V7-Souvenir) : fond orange, encre sombre ; la date, le titre en étiquette d'encre (droite), les
 * minimoas de la tablée, la phrase. Ni prénom, ni visage, ni nom de lieu, dans l'app comme sur la carte partagée.
 */
export function SouvenirCard({ ref, date, title, pets, line, story, offscreen, accessibilityLabel }: SouvenirCardProps) {
  const body = (
    <>
      <Text variant="bodyBold" size={story ? 20 : 17} color={SCENE_INK}>
        {date}
      </Text>
      <View style={styles.chip}>
        <Text variant="bodyBold" size={story ? 20 : 17} color={color.pure}>
          {title}
        </Text>
      </View>
      <View style={styles.pets}>
        {pets.slice(0, 6).map((p, i) => (
          <PetBadge key={i} species={p.species} outfit={p.outfit} size={story ? 48 : 40} background={petTint[p.species]} ring={color.pure} />
        ))}
      </View>
      {story ? <Title text={line} size={30} color={SCENE_INK} /> : (
        <Text variant="bodyBold" size={18} color={SCENE_INK}>
          {line}
        </Text>
      )}
    </>
  );
  if (story) {
    return (
      <View
        pointerEvents={offscreen ? 'none' : undefined}
        accessibilityElementsHidden={offscreen}
        importantForAccessibility={offscreen ? 'no-hide-descendants' : undefined}
        style={offscreen ? captureOnly.host : undefined}
      >
        <View ref={ref} collapsable={false} style={styles.story}>
          <Panel gradient="orange" radius={0} padding="none" ink={SCENE_INK} style={styles.storyFill}>
            {body}
            <Text variant="bodyBold" size={16} color={SCENE_INK} center style={styles.url}>
              {story.url}
            </Text>
          </Panel>
        </View>
      </View>
    );
  }
  return (
    <View accessible accessibilityLabel={accessibilityLabel}>
      <Panel gradient="orange" radius={radius.card} padding="none" ink={SCENE_INK} style={styles.app}>
        {body}
      </Panel>
    </View>
  );
}

const styles = themed(() => ({
  app: { padding: 18, gap: space.md },
  story: { ...STORY_SIZE, overflow: 'hidden' },
  // Zones libres de texte des stories : 84 pt en haut, 114 pt en bas.
  storyFill: { flex: 1, paddingTop: 96, paddingHorizontal: 28, gap: space.lg },
  chip: { alignSelf: 'flex-start', backgroundColor: SCENE_INK, borderRadius: radius.field, paddingHorizontal: 12, paddingVertical: 8 },
  pets: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  url: { position: 'absolute', left: 0, right: 0, bottom: 120 },
}));
