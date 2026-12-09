import type { ComponentRef, Ref } from 'react';
import { View } from 'react-native';

import { Panel } from '../atoms/Panel';
import { PetBadge } from '../atoms/PetBadge';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { captureOnly } from '../lib/styles';
import { color, onGradient, petTint, radius, SCENE_INK, speciesGradient, space, themed } from '../theme';
import type { PetLook } from '../types';
import { STORY_SIZE } from './StoryCard';

export interface PlanShareCardProps {
  ref?: Ref<ComponentRef<typeof View>>;
  /** Le minimoa de qui partage : la couleur de sa scène. */
  pet: PetLook;
  /** Titre du plan (pas de lieu, pas d'heure). */
  planTitle: string;
  /** Les minimoas de la tablée (jamais un visage ni un prénom). */
  pets: readonly PetLook[];
  /** « Nino nous a mis à la même table. » */
  headline: string;
  /** « Son explication : » et les phrases sans prénom (vide : seulement le titre). */
  kicker?: string;
  lines: readonly string[];
  /** « minimoa.app ». */
  url: string;
  offscreen?: boolean;
}

/**
 * La carte partagée d'une tablée (V7-Histoire, 9:16, capturée en 1080 × 1920) : la scène du minimoa, le titre du plan,
 * les minimoas de la tablée, la phrase et l'explication sans prénom. Ni visage, ni prénom, ni lieu, ni heure.
 */
export function PlanShareCard({ ref, pet, planTitle, pets, headline, kicker, lines, url, offscreen }: PlanShareCardProps) {
  const g = speciesGradient[pet.species];
  const ink = onGradient[g] ?? SCENE_INK;
  return (
    <View
      pointerEvents={offscreen ? 'none' : undefined}
      accessibilityElementsHidden={offscreen}
      importantForAccessibility={offscreen ? 'no-hide-descendants' : undefined}
      style={offscreen ? captureOnly.host : undefined}
    >
      <View ref={ref} collapsable={false} style={styles.card}>
        <Panel gradient={g} radius={0} padding="none" style={styles.fill}>
          <View style={styles.chip}>
            <Text variant="bodyBold" size={17} color={color.pure} numberOfLines={3}>
              {planTitle}
            </Text>
          </View>
          <View style={styles.pets}>
            {pets.slice(0, 6).map((p, i) => (
              <PetBadge key={i} species={p.species} outfit={p.outfit} size={44} background={petTint[p.species]} ring={color.pure} />
            ))}
          </View>
          <Title text={headline} size={44} color={ink} />
          {lines.length > 0 ? (
            <View style={styles.lines}>
              {kicker ? (
                <Text variant="bodyBold" size={15} color={ink}>
                  {kicker}
                </Text>
              ) : null}
              {lines.map((l, i) => (
                <Text key={i} variant="bodyBold" size={16} color={ink}>
                  {l}
                </Text>
              ))}
            </View>
          ) : null}
          <Text variant="bodyBold" size={16} color={ink} center style={styles.url}>
            {url}
          </Text>
        </Panel>
      </View>
    </View>
  );
}

const styles = themed(() => ({
  card: { ...STORY_SIZE, overflow: 'hidden' },
  fill: { flex: 1, paddingTop: 96, paddingHorizontal: 28, gap: space.md },
  chip: { alignSelf: 'flex-start', backgroundColor: SCENE_INK, borderRadius: radius.compact, paddingHorizontal: 14, paddingVertical: 10 },
  pets: { flexDirection: 'row', gap: 4 },
  lines: { gap: space.sm },
  url: { position: 'absolute', left: 0, right: 0, bottom: 120 },
}));
