import type { Outfit, Species } from '@blowy/domain';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { DressedPet } from '../atoms/DressedPet';
import { Halo } from '../atoms/Halo';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { StatTile } from '../molecules/StatTile';
import { color, radius, space, speciesHalo, themed } from '../theme';

export interface MeHeroProps {
  /** Ton minimoa, en médaillon dans son halo. */
  pet: { species: Species; outfit?: Outfit | null; name: string };
  /** « ALEX » (en capitales). */
  title: string;
  /** « Avec Nino depuis 23 jours ». */
  subtitle?: string | null;
  /** Les chiffres réels (liens, jours d'affilée, objets) ; vide : pas de rangée. */
  stats?: readonly { key: string; value: number; label: string; onPress?: () => void }[];
  right?: ReactNode;
}

const MEDAL = 84;

/**
 * Tête de Moi (W-B7) : ton minimoa en médaillon cerclé de sa couleur, ton prénom en capitales, depuis quand vous êtes
 * ensemble ; puis une carte de trois chiffres. Le halo du minimoa éclaire le haut de l'écran.
 */
export function MeHero({ pet, title, subtitle, stats, right }: MeHeroProps) {
  const halo = speciesHalo[pet.species];
  return (
    <View style={styles.root}>
      <Halo color={halo} cx={0.18} cy={0.2} r={0.55} strength={0.32} style={styles.halo} />
      <View style={styles.row}>
        <View style={[styles.medal, { borderColor: halo }]} accessible accessibilityRole="image" accessibilityLabel={pet.name}>
          <DressedPet species={pet.species} outfit={pet.outfit ?? undefined} pose="joie" size={MEDAL + 6} />
        </View>
        <View style={styles.grow}>
          <Title text={title} size={52} numberOfLines={1} />
          {subtitle ? (
            <Text size={14} color={color.mute}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      {stats?.length ? (
        <View style={styles.stats}>
          {stats.map((s) => (
            <StatTile key={s.key} value={String(s.value)} count={s.value} label={s.label} onPress={s.onPress} style={styles.tile} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = themed(() => ({
  root: { gap: space.lg },
  halo: { top: -120, left: -60, right: -60, bottom: -40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  medal: { width: MEDAL, height: MEDAL, borderRadius: MEDAL / 2, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-start', backgroundColor: color.night },
  grow: { flex: 1, minWidth: 0, gap: 2 },
  stats: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: radius.card, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line },
  tile: { alignItems: 'center', backgroundColor: color.card },
}));
