import { View } from 'react-native';

import { ProgressBar } from '../atoms/ProgressBar';
import { Text } from '../atoms/Text';
import { useUiStrings } from '../lib/strings';
import { color, radius, speciesHalo, theme, themed } from '../theme';

/** Couleur d'une jauge (W-Soin) : faim au vert de Nino, jeu au violet de Pia, sommeil au jaune. */
export type NeedGaugeTone = 'faim' | 'jeu' | 'sommeil';

export interface NeedGauge {
  key: string;
  label: string;
  /** 0 à 100. */
  value: number;
  tone: NeedGaugeTone;
  accessibilityLabel: string;
}

const TONE: Record<NeedGaugeTone, () => string> = {
  faim: () => speciesHalo.nino,
  jeu: () => speciesHalo.pia,
  sommeil: () => color.accent,
};

/** Les trois besoins du minimoa dans une carte (W-Soin) : nom et pourcentage, barre de 10 pt dessous. */
export function NeedGauges({ items }: { items: readonly NeedGauge[] }) {
  const ui = useUiStrings();
  return (
    <View style={styles.card}>
      {items.map((g) => {
        const v = Math.round(Math.max(0, Math.min(100, g.value)));
        return (
          <View key={g.key} style={styles.gauge} accessible accessibilityRole="progressbar" accessibilityLabel={g.accessibilityLabel} accessibilityValue={{ min: 0, max: 100, now: v }}>
            <View style={styles.head}>
              <Text variant="bodyHeavy" size={13} numberOfLines={1} style={styles.label}>
                {g.label}
              </Text>
              <Text size={13} color={theme.texte2}>
                {ui.percent(v)}
              </Text>
            </View>
            <ProgressBar value={v / 100} height={10} color={TONE[g.tone]()} />
          </View>
        );
      })}
    </View>
  );
}

const styles = themed(() => ({
  card: {
    flexDirection: 'row',
    gap: 14,
    padding: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: theme.verre.filet,
    backgroundColor: color.panel,
  },
  gauge: { flex: 1, gap: 6 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 4 },
  label: { flexShrink: 1 },
}));
