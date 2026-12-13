import { View } from 'react-native';

import type { VerreName } from '../assets/verre';
import { Text } from '../atoms/Text';
import { Verre } from '../atoms/Verre';
import { color, radius, themed } from '../theme';

export interface CountPillProps {
  /** Objet de verre devant le chiffre (flamme, étoile, cœur). */
  objet: VerreName;
  /** « 6 jours », « 4 liens », « + 10 ». */
  label: string;
  accessibilityLabel?: string;
}

/** Pilule d'en-tête (W-Accueil, W-C4) : un objet de verre et un chiffre, 44 pt de haut, carte prune bordée. */
export function CountPill({ objet, label, accessibilityLabel }: CountPillProps) {
  return (
    <View style={styles.pill} accessible accessibilityLabel={accessibilityLabel ?? label}>
      <Verre name={objet} size={30} />
      <Text variant="bodyBold" size={15}>
        {label}
      </Text>
    </View>
  );
}

const styles = themed(() => ({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingLeft: 8, paddingRight: 14, borderRadius: radius.pill, backgroundColor: color.panel, borderWidth: 1, borderColor: color.line },
}));
