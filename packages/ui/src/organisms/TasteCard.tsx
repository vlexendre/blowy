import type { Outfit, Species } from '@blowy/domain';
import { View } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { DressedPet } from '../atoms/DressedPet';
import { Glyph } from '../atoms/Glyph';
import { Objet } from '../atoms/Objet';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { Appear } from '../motion/Appear';
import { color, inner, radius, shadow, themed } from '../theme';

export interface TasteChoice<K extends string> {
  key: K;
  label: string;
  hint?: string | null;
  objet: ObjetName;
}

export interface TasteCardProps<K extends string> {
  /** La question, dite par le minimoa (Bricolage condensé : le minimoa parle). */
  question: string;
  choices: readonly TasteChoice<K>[];
  selected: K | null;
  onSelect: (key: K) => void;
  pet: { species: Species; outfit?: Outfit | null };
  /** Sa réaction au choix, dans une bulle. */
  reaction?: string | null;
  /** Change à chaque question : la carte arrive comme la suivante d'une pile. */
  cardKey: string;
}

/** Une question de l'inscription (V7-Questions) : une carte de la pile, le minimoa, deux choix avec leur objet. */
export function TasteCard<K extends string>({ question, choices, selected, onSelect, pet, reaction, cardKey }: TasteCardProps<K>) {
  return (
    <View style={styles.stack}>
      {/* La carte suivante, dessous (la pile). */}
      <View style={styles.under} />
      <Appear key={cardKey} distance={18} duration={260} style={styles.card}>
        <Text variant="h2" size={30} accessibilityRole="header" style={styles.question}>
          {question}
        </Text>
        <View style={styles.petRow}>
          <DressedPet species={pet.species} pose={selected ? 'joie' : 'neutre'} size={110} animated />
          {reaction ? (
            <View style={styles.bubble}>
              <Text variant="bodyBold" size={16}>
                {reaction}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.choices} accessibilityRole="radiogroup">
          {choices.map((c) => {
            const on = selected === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => onSelect(c.key)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={c.hint ? `${c.label}. ${c.hint}` : c.label}
                style={[styles.choice, on && styles.on]}
              >
                <Objet name={c.objet} size={48} />
                <View style={styles.choiceBody}>
                  <Text variant="bodyBold" size={17}>
                    {c.label}
                  </Text>
                  {c.hint ? (
                    <Text size={15} muted>
                      {c.hint}
                    </Text>
                  ) : null}
                </View>
                <View style={[styles.radio, on && styles.radioOn]}>{on ? <Glyph name="check" size={14} color={color.dark} /> : null}</View>
              </Pressable>
            );
          })}
        </View>
      </Appear>
    </View>
  );
}

const PAD = 14;
const styles = themed(() => ({
  stack: { paddingBottom: 10 },
  under: { position: 'absolute', left: 16, right: 16, bottom: 0, height: 40, borderRadius: radius.card, backgroundColor: color.panel, opacity: 0.6 },
  card: { backgroundColor: color.panel, borderRadius: radius.card, padding: PAD, gap: 12, ...shadow.card },
  question: { textTransform: 'none', minHeight: 72 },
  petRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 110 },
  bubble: { flexShrink: 1, backgroundColor: color.panel, borderRadius: radius.compact, paddingHorizontal: 14, paddingVertical: 10, ...shadow.soft },
  choices: { gap: 8 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, padding: 10, borderRadius: inner(radius.card, PAD), borderWidth: 2, borderColor: 'transparent' },
  on: { borderColor: color.link, backgroundColor: color.card },
  choiceBody: { flex: 1, gap: 2 },
  radio: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: color.mute, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: color.accent, borderColor: color.accent },
}));
