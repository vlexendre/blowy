import { type StyleProp, View, type ViewStyle } from 'react-native';

import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { Verre } from '../atoms/Verre';
import { color, radius, theme, themed } from '../theme';

export interface TogetherCardProps {
  /** Emoji de l'habitude. */
  emoji?: string;
  /** La phrase de l'API (« 3 personnes près de toi tiennent aussi Marcher. La tenir ensemble ? »). */
  text: string;
  /** `idle` : proposer · `waiting` : déjà dit oui · `started` : le groupe a démarré. */
  state: 'idle' | 'waiting' | 'started';
  /** Ligne d'état sous la phrase (« En attente des autres »), pour `waiting` et `started`. */
  stateLine?: string;
  /** Libellé du bouton (« La tenir ensemble », « Retirer », « Ouvrir le groupe »). */
  actionLabel: string;
  onAction: () => void;
  loading?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Suggestion « la tenir ensemble » (spéc. §26) : un nombre de personnes, jamais d'identité ; une action. */
export function TogetherCard({ text, state, stateLine, actionLabel, onAction, loading, style }: TogetherCardProps) {
  // W-B6 : carte en pointillé, la main de verre, la phrase de l'API, un bouton pilule à droite (contour au repos).
  return (
    <View style={[styles.card, style]}>
      <Verre name="main" size={52} />
      <View style={styles.texts}>
        <Text variant="bodyHeavy" size={15}>
          {text}
        </Text>
        {stateLine && state !== 'idle' ? (
          <Text size={13} color={color.mute}>
            {stateLine}
          </Text>
        ) : null}
      </View>
      <Pressable onPress={onAction} disabled={loading} accessibilityLabel={actionLabel} accessibilityState={{ busy: !!loading }} style={[styles.action, state === 'started' ? styles.actionOn : null]}>
        <Text variant="bodyHeavy" size={14} color={state === 'started' ? color.dark : color.white} numberOfLines={2} center>
          {actionLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = themed(() => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingRight: 14,
    paddingLeft: 10,
    borderRadius: radius.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.verre.filetFort,
    backgroundColor: color.panel,
  },
  texts: { flex: 1, minWidth: 0, gap: 2 },
  action: { minHeight: 44, maxWidth: 130, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: theme.verre.filetFort, alignItems: 'center', justifyContent: 'center' },
  actionOn: { backgroundColor: color.accent, borderColor: color.accent },
}));
