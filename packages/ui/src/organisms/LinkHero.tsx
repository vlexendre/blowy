import type { Outfit, Species } from '@blowy/domain';
import { View } from 'react-native';

import { DressedPet } from '../atoms/DressedPet';
import { Halo } from '../atoms/Halo';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { StatTile } from '../molecules/StatTile';
import { color, radius, speciesHalo, theme, themed } from '../theme';

interface HeroPet {
  species: Species;
  outfit?: Outfit | null;
  name: string;
}

export interface LinkHeroProps {
  mine: HeroPet;
  theirs: HeroPet;
  /** « TOI ET MALIK ». */
  title: string;
  /** « Présentés par Nino le 21 novembre ». */
  subtitle?: string | null;
  /** Trois chiffres du lien (série, niveau, messages). */
  stats: readonly { key: string; value: string; label: string; count?: number }[];
}

/**
 * Haut de « Le lien » (W-C6) : les deux minimoas penchés l'un vers l'autre sur le halo du minimoa de l'autre, le titre
 * en capitales, la ligne de la rencontre, puis trois chiffres dans une carte.
 */
export function LinkHero({ mine, theirs, title, subtitle, stats }: LinkHeroProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.pets}>
        <Halo color={speciesHalo[theirs.species]} strength={0.3} cy={0.5} r={0.5} style={styles.halo} />
        <View style={[styles.pet, styles.left]} accessible accessibilityLabel={mine.name}>
          <DressedPet species={mine.species} outfit={mine.outfit ?? null} pose="joie" size={140} />
        </View>
        <View style={[styles.pet, styles.right]} accessible accessibilityLabel={theirs.name}>
          <DressedPet species={theirs.species} outfit={theirs.outfit ?? null} pose="joie" size={140} />
        </View>
      </View>
      <View style={styles.head}>
        <Title text={title} variant="h2" size={40} center numberOfLines={2} />
        {subtitle ? (
          <Text size={14} color={color.mute} center>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.stats}>
        {stats.map((s) => (
          <StatTile key={s.key} value={s.value} count={s.count} label={s.label} style={styles.tile} />
        ))}
      </View>
    </View>
  );
}

const styles = themed(() => ({
  wrap: { gap: 12 },
  pets: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', height: 170 },
  halo: { position: 'absolute', left: -60, right: -60, top: -80, bottom: -60 },
  pet: { width: 140 },
  left: { marginRight: -10, transform: [{ rotate: '-4deg' }] },
  right: { marginLeft: -10, transform: [{ rotate: '4deg' }] },
  head: { gap: 6, alignItems: 'center' },
  stats: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: radius.card, backgroundColor: color.panel, borderWidth: 1, borderColor: theme.verre.filet },
  tile: { flex: 1 },
}));
