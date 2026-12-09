import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Text } from '../atoms/Text';
import { color, space, themed } from '../theme';

export interface PlanActionBarProps {
  /** Une phrase au-dessus (« Nino attend encore quelqu’un pour confirmer. »). */
  note?: string | null;
  /** Lien à gauche (« Me retirer », « Annuler mon plan »), 44 pt. */
  linkLabel?: string;
  onLink?: () => void;
  /** Le seul bouton principal, ou l'état (`done` : « Tu es partant », coché, sans action). */
  label: string;
  onPress?: () => void;
  done?: boolean;
  disabled?: boolean;
  loading?: boolean;
}

/** Pied d'une fiche de plan, épinglé en bas : une phrase, un lien, un bouton. */
export function PlanActionBar({ note, linkLabel, onLink, label, onPress, done = false, disabled, loading }: PlanActionBarProps) {
  return (
    <View style={styles.root}>
      {note ? <Text size={16}>{note}</Text> : null}
      <View style={styles.row}>
        {linkLabel && onLink ? <Button label={linkLabel} variant="link" onPress={onLink} /> : null}
        <Button
          label={label}
          onPress={onPress}
          variant={done ? 'off' : 'accent'}
          icon={done ? 'check' : undefined}
          disabled={disabled || (done && !onPress)}
          loading={loading}
          block
          style={styles.main}
        />
      </View>
    </View>
  );
}

const styles = themed(() => ({
  root: { gap: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: color.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  main: { flex: 1 },
}));
