import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Text } from '../atoms/Text';
import { StatusLine } from '../molecules/StatusLine';
import { space, themed } from '../theme';

export interface PlanActionBarProps {
  /** Une phrase au-dessus (« Nino attend encore quelqu’un pour confirmer. »). */
  note?: string | null;
  /** Lien à gauche (« Me retirer », « Annuler mon plan »), 44 pt. */
  linkLabel?: string;
  onLink?: () => void;
  /** Le seul bouton principal, ou un statut (`done` : « Tu es partant », coché, non actionnable). */
  label: string;
  onPress?: () => void;
  done?: boolean;
  /** Statut sans coche (« Complet »). */
  plain?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

/** Pied d'une fiche de plan, épinglé en bas : une phrase, un lien, un bouton. */
export function PlanActionBar({ note, linkLabel, onLink, label, onPress, done = false, plain = false, disabled, loading }: PlanActionBarProps) {
  return (
    <View style={styles.root}>
      {note ? <Text size={16}>{note}</Text> : null}
      <View style={styles.row}>
        {linkLabel && onLink ? <Button label={linkLabel} variant="link" onPress={onLink} /> : null}
        {!label ? null : done ? (
          <StatusLine label={label} plain={plain} style={styles.main} />
        ) : (
          <Button label={label} onPress={onPress} disabled={disabled} loading={loading} block style={styles.main} />
        )}
      </View>
    </View>
  );
}

const styles = themed(() => ({
  // Pas de filet au-dessus du pied (revue V7).
  root: { gap: space.sm, paddingTop: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  main: { flex: 1 },
}));
