import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

import { Objet } from '../atoms/Objet';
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
 * Souvenir d'un plan (V7-Souvenir) : scène corail, encre sombre ; la date, le titre posé sur la scène, les
 * minimoas de la tablée, la phrase. Ni prénom, ni visage, ni nom de lieu, dans l'app comme sur la carte partagée.
 */
export function SouvenirCard({ ref, date, title, pets, line, story, offscreen, accessibilityLabel }: SouvenirCardProps) {
  const body = (
    <>
      <Text variant="bodyBold" size={story ? 20 : 17} color={SCENE_INK}>
        {date}
      </Text>
      {/* Le titre posé directement sur la scène (maquette), pas d'étiquette. */}
      <Title text={title.toUpperCase()} size={story ? 30 : 24} color={SCENE_INK} />
      <View style={styles.pets}>
        {pets.slice(0, 6).map((p, i) => (
          <PetBadge key={i} species={p.species} outfit={p.outfit} size={story ? 48 : 40} background={petTint[p.species]} ring={color.pure} />
        ))}
      </View>
      <Text variant="bodyBold" size={story ? 20 : 17} color={SCENE_INK}>
        {line}
      </Text>
    </>
  );
  const bodyApp = (
    <>
      <Text variant="bodyBold" size={16} color={SCENE_INK}>
        {date}
      </Text>
      <Text variant="bodyBold" size={22} color={SCENE_INK}>
        {title}
      </Text>
      <Text variant="bodyBold" size={17} color={SCENE_INK}>
        {line}
      </Text>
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
          <Panel gradient="coral" radius={0} padding="none" ink={SCENE_INK} style={styles.storyFill}>
            {body}
            <Text variant="bodyBold" size={16} color={SCENE_INK} center style={styles.url}>
              {story.url}
            </Text>
          </Panel>
        </View>
      </View>
    );
  }
  // Écran : les minimoas de la tablée débordent du bord haut, le cotillon du coin (passe « chaleur »).
  return (
    <View accessible accessibilityLabel={accessibilityLabel} style={styles.appWrap}>
      <Panel gradient="coral" radius={radius.card} padding="none" ink={SCENE_INK} style={styles.app}>
        {bodyApp}
      </Panel>
      <View style={styles.appPets} pointerEvents="none">
        {pets.slice(0, 6).map((p, i) => (
          <PetBadge key={i} species={p.species} outfit={p.outfit} size={48} background={petTint[p.species]} ring={color.pure} style={i > 0 ? styles.overlap : undefined} />
        ))}
      </View>
      <Objet name="cotillon" size={64} style={styles.corner} />
    </View>
  );
}

const styles = themed(() => ({
  app: { padding: 18, paddingTop: 34, gap: space.sm },
  appWrap: { marginTop: 24 },
  appPets: { position: 'absolute', top: -24, left: 14, flexDirection: 'row' },
  overlap: { marginLeft: -10 },
  corner: { position: 'absolute', top: -18, right: 16 },
  story: { ...STORY_SIZE, overflow: 'hidden' },
  // Zones libres de texte des stories : 84 pt en haut, 114 pt en bas.
  storyFill: { flex: 1, paddingTop: 96, paddingHorizontal: 28, gap: space.lg },
  pets: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  url: { position: 'absolute', left: 0, right: 0, bottom: 120 },
}));
