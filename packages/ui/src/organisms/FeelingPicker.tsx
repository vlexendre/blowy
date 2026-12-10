import { View } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { Objet } from '../atoms/Objet';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { color, radius, themed } from '../theme';

export interface FeelingChoice<K extends string> {
  key: K;
  label: string;
  objet: ObjetName;
}

export interface FeelingPickerProps<K extends string> {
  choices: readonly FeelingChoice<K>[];
  selected?: K | null;
  onSelect: (key: K) => void;
  disabled?: boolean;
}

/** Trois tuiles (« Super », « Sympa », « Bof ») avec leur objet ; la choisie est cerclée. */
export function FeelingPicker<K extends string>({ choices, selected, onSelect, disabled }: FeelingPickerProps<K>) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {choices.map((c) => {
        const on = selected === c.key;
        return (
          <Pressable
            key={c.key}
            onPress={() => onSelect(c.key)}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled }}
            accessibilityLabel={c.label}
            style={[styles.tile, on && styles.on]}
          >
            <Objet name={c.objet} size={44} />
            <Text variant="bodyBold" size={17} center numberOfLines={1}>
              {c.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() => ({
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, minHeight: 88, borderRadius: radius.compact, borderWidth: 1, borderColor: color.line, backgroundColor: color.panel, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10 },
  on: { borderWidth: 2, borderColor: color.link, backgroundColor: color.card },
}));
