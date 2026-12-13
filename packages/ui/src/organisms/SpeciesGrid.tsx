import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { View } from 'react-native';

import { Figure } from '../atoms/Figure';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';

export interface SpeciesGridProps {
  value: Species;
  onChange: (s: Species) => void;
  /** Les quatre cartes, dans l'ordre de la maquette : nom et caractère (« Curieux, bavard »). */
  options: readonly { species: Species; name: string; trait: string }[];
}

/** Choisis ton minimoa (W-A2) : grille 2 × 2 de cartes de 196 pt, la choisie cerclée de jaune (3 pt). */
export function SpeciesGrid({ value, onChange, options }: SpeciesGridProps) {
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {options.map((o) => {
        const on = o.species === value;
        return (
          <Pressable
            key={o.species}
            onPress={() => onChange(o.species)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, checked: on }}
            accessibilityLabel={`${o.name}, ${o.trait}`}
            bounceKey={on}
            style={{
              width: '47.9%',
              flexGrow: 1,
              flexBasis: 0,
              minWidth: '40%',
              height: 196,
              borderRadius: 32,
              borderWidth: on ? 3 : 1,
              borderColor: on ? kit.jaune : kit.filetTuile,
              backgroundColor: kit.carte,
              paddingTop: 6,
              paddingBottom: 10,
              alignItems: 'center',
            }}
          >
            <Figure species={o.species} w={112} h={138} />
            <Typo size={18} weight="display" leading={1.22}>
              {o.name}
            </Typo>
            <Typo size={13} color={kit.texte2}>
              {o.trait}
            </Typo>
          </Pressable>
        );
      })}
    </View>
  );
}
