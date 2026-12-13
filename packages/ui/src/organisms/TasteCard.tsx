import type { Outfit, Species } from '@blowy/domain';
import { View } from 'react-native';

import type { ObjetName } from '../assets/objets';
import { DressedPet } from '../atoms/DressedPet';
import { Halo } from '../atoms/Halo';
import { Pressable } from '../atoms/Pressable';
import { Text } from '../atoms/Text';
import { Title } from '../atoms/Title';
import { Appear } from '../motion/Appear';
import { color, radius, space, speciesHalo, themed } from '../theme';

export interface TasteChoice<K extends string> {
  key: K;
  label: string;
  hint?: string | null;
  /** Gardé pour la forme : la maquette de nuit n'a plus d'objet devant les réponses. */
  objet?: ObjetName;
}

export interface TasteCardProps<K extends string> {
  /** La question, posée par le minimoa. */
  question: string;
  choices: readonly TasteChoice<K>[];
  selected: K | null;
  onSelect: (key: K) => void;
  pet: { species: Species; outfit?: Outfit | null };
  /** Sa réaction au choix, dans sa bulle jaune. */
  reaction?: string | null;
  /** Change à chaque question : la question suivante arrive en glissant. */
  cardKey: string;
  /** Sous les réponses (« Il n’y a pas de bonne réponse. »). */
  note?: string;
}

/**
 * Une question de l'inscription (W-A3) : le minimoa en héros dans son halo, la question en capitales centrée, deux
 * réponses en pilules (la choisie cerclée de jaune), sa réaction dans une bulle jaune.
 */
export function TasteCard<K extends string>({ question, choices, selected, onSelect, pet, reaction, cardKey, note }: TasteCardProps<K>) {
  return (
    <View style={styles.root}>
      <View style={styles.hero}>
        <Halo color={speciesHalo[pet.species]} cy={0.5} r={0.5} strength={0.5} />
        <DressedPet species={pet.species} outfit={pet.outfit ?? undefined} pose={selected ? 'joie' : 'neutre'} size={150} animated />
        {reaction ? (
          <Appear key={reaction} from="below" distance={6} duration={200} style={styles.bubble}>
            <Text variant="bodyBold" size={15} color={color.dark} center>
              {reaction}
            </Text>
          </Appear>
        ) : null}
      </View>
      <Appear key={cardKey} distance={18} duration={260} style={styles.body}>
        <Title text={question.toLocaleUpperCase()} size={44} center />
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
                <Text variant="bodyBold" size={17}>
                  {c.label}
                </Text>
                {c.hint ? (
                  <Text size={14} muted>
                    {c.hint}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        {note ? (
          <Text size={13} center muted>
            {note}
          </Text>
        ) : null}
      </Appear>
    </View>
  );
}

const styles = themed(() => ({
  root: { gap: space.lg },
  hero: { alignItems: 'center', justifyContent: 'flex-end', minHeight: 190, paddingTop: space.sm },
  bubble: { position: 'absolute', bottom: -6, maxWidth: '80%', backgroundColor: color.accent, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
  body: { gap: space.lg },
  choices: { gap: space.md },
  choice: { minHeight: 58, justifyContent: 'center', gap: 2, paddingHorizontal: 20, paddingVertical: 10, borderRadius: radius.button, backgroundColor: color.panel, borderWidth: 2, borderColor: color.line },
  on: { borderColor: color.accent },
}));
