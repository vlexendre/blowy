import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { ItemImage } from '../atoms/ItemImage';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { BottomBar, CtaButton, NightHeader, speciesRing } from '../molecules/NightKit';
import { Canvas } from './Canvas';

export interface WardrobeTile {
  id: string;
  name: string;
  /** « Porté », « À toi », « Minimoa+ », l'étape à franchir. */
  sub: string;
  state: 'worn' | 'owned' | 'locked' | 'premium';
  accessibilityLabel: string;
  accessibilityHint?: string;
}

export interface WardrobeTemplateProps {
  title: string;
  /** À droite du titre (pastille). */
  chip?: ReactNode;
  species: Species;
  outfit: Outfit;
  petLabel: string;
  tabs: readonly { key: string; label: string; badge?: boolean }[];
  activeTab: string;
  onTab: (key: string) => void;
  tiles: readonly WardrobeTile[];
  onTile: (id: string) => void;
  /** Entre les cases et le bouton (bannière d'erreur, collection, essayage). */
  below?: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  /** Cadenas des objets Minimoa+ : libellé lu (décoratif sinon). */
  lockLabel?: string;
}

/**
 * Garde-robe (W-GardeRobe), au point près : « GARDE-ROBE » et sa pastille, le minimoa habillé (290 pt) sur son halo,
 * quatre catégories en pilules (la choisie en blanc), les cases de 118 pt sur trois colonnes (portée : filet jaune et
 * « Porté » ; Minimoa+ : pointillés, objet estompé, petit cadenas), le bouton en bas.
 */
export function WardrobeTemplate({ title, chip, species, outfit, petLabel, tabs, activeTab, onTab, tiles, onTile, below, primaryLabel, onPrimary }: WardrobeTemplateProps) {
  const { width } = useWindowDimensions();
  const tileW = Math.floor((width - 32 - 20) / 3);
  const head = (
    <>
      <Glow color={speciesRing[species]} size={520} top={70} opacity={0.4} />
      <NightHeader title={title} size={34} right={chip} />
      <At top={112} center>
        <Figure species={species} outfit={outfit} crop="dressed" w={290} h={300} animated accessibilityLabel={petLabel} />
      </At>
      <At top={424} left={16} right={16} style={{ flexDirection: 'row', gap: 8 }}>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8, flex: 1 }}>
          {tabs.map((tab) => {
            const on = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                onPress={() => onTab(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={tab.label}
                style={{ flex: 1, height: 44, borderRadius: 999, backgroundColor: on ? kit.blanc : kit.surface, alignItems: 'center', justifyContent: 'center' }}
              >
                <Typo size={15} weight={700} color={on ? kit.encreJaune : kit.blanc}>
                  {tab.label}
                </Typo>
                {tab.badge ? <View style={{ position: 'absolute', top: 6, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: kit.jaune }} /> : null}
              </Pressable>
            );
          })}
        </View>
      </At>
    </>
  );
  return (
    <Canvas scroll head={head} flowTop={482} gap={10} flowBottom={110} fixed={<BottomBar veil><CtaButton label={primaryLabel} onPress={onPrimary} /></BottomBar>}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {tiles.map((it) => {
          const worn = it.state === 'worn';
          const plus = it.state === 'premium';
          const dim = plus || it.state === 'locked';
          return (
            <Pressable
              key={it.id}
              onPress={() => onTile(it.id)}
              accessibilityLabel={it.accessibilityLabel}
              accessibilityHint={it.accessibilityHint}
              accessibilityState={{ selected: worn }}
              style={{
                width: tileW,
                height: 118,
                borderRadius: 28,
                borderWidth: worn ? 2 : 1,
                borderStyle: plus ? 'dashed' : 'solid',
                borderColor: worn ? kit.jaune : plus ? kit.pointille : kit.filetTuile,
                backgroundColor: kit.carte,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View style={{ width: 84, height: 72, alignItems: 'center', justifyContent: 'center', opacity: dim ? 0.55 : 1 }}>
                <ItemImage id={it.id} size={68} />
              </View>
              <Typo size={14} weight={700} numberOfLines={1} style={{ maxWidth: '92%' }}>
                {it.name}
              </Typo>
              <Typo size={13} color={worn ? kit.jaune : kit.texte2} numberOfLines={1} leading={1.15} style={{ maxWidth: '92%' }}>
                {it.sub}
              </Typo>
              {plus ? (
                <View style={{ position: 'absolute', right: 6, top: 6 }}>
                  <Verre name="cadenas" size={26} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {below}
    </Canvas>
  );
}
