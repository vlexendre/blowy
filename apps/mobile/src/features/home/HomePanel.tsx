import type { Pet } from '@blowy/contract';
import type { CareAction } from '@blowy/domain';
import { CareBar, formBodyPose, GLASS_TILE_HEIGHT, GlassTile, NeedGauges, PetStage, usePetLure, Verre } from '@blowy/ui';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { SESSION_SIZE } from '@/features/chemin';

import { careAvailable } from '@/features/pet';
import { accueil as t } from '@/locales/accueil';
import { careLabel, needLabel } from '@/locales/content';

import { useHomeCompact } from './compact';
import { type HomeMood, homePanelGradient } from './logic';
import type { PetPlay } from './play';


/**
 * La scène du minimoa de l'accueil (V7-Accueil `.panneau`) : 360 pt (276 sur petit écran), le nom en affiche,
 * l'humeur en un mot, « Garde-robe » et la bulle en haut à droite, le minimoa centré et posé au sol, les quatre soins
 * (objets réels) en rangée à cheval sur le bas de la scène (sans libellé sur petit écran, le mot reste lu), « Le
 * réveiller » à leur place quand il dort. Toucher le minimoa : un câlin.
 * Sous la scène (W-Soin) : les trois jauges (faim, jeu, sommeil) dans une carte, puis quatre tuiles de verre :
 * nourrir, jouer, coucher, et « Habiller » (la garde-robe) ; le dernier geste garde un filet jaune.
 */
/** Soins en tuiles : le câlin se fait en touchant le minimoa. */
const TILE_ACTIONS: readonly CareAction[] = ['feed', 'play', 'nap'];
/** Hauteur de la carte des jauges (12 + 18 + 6 + 10 + 12, filets compris). */
const GAUGES_HEIGHT = 60;
/** Espace entre la scène, la carte et les tuiles. */
const GAP = 12;
const gauge = (key: 'hunger' | 'mood' | 'energy', tone: 'faim' | 'jeu' | 'sommeil', value: number) => ({
  key,
  tone,
  value,
  label: t.gauges[key],
  accessibilityLabel: t.needA11y(t.gauges[key] ?? needLabel[key]?.name ?? key, Math.round(Math.max(0, Math.min(100, value)))),
});

export function HomePanel({
  pet,
  mood,
  speech,
  play,
  sleepAfter,
  onSleepChange,
  onWardrobe,
}: {
  pet: Pet;
  mood: HomeMood;
  speech: string | null;
  play: PetPlay;
  sleepAfter: number | null;
  onSleepChange: (asleep: boolean) => void;
  onWardrobe: () => void;
}) {
  const small = useHomeCompact();
  const lure = usePetLure();
  const [last, setLast] = useState<CareAction | null>(null);
  const labels = useMemo(
    () => Object.fromEntries((Object.keys(careLabel) as CareAction[]).map((a) => [a, { ...careLabel[a], action: t.tiles[a] ?? careLabel[a]?.action ?? a }])) as typeof careLabel,
    [],
  );
  const height = small ? 276 : 360;
  const pose = formBodyPose(pet.form);
  // Les phrases qui restent affichées dans la bulle (questions, repos, sieste, coucou) : la plus contraignante fixe la
  // taille du minimoa. Les réactions passagères (soins, refus, erreurs) se déplacent ou se tronquent sans la changer.
  const speechSamples = useMemo(() => [t.questionsLine(SESSION_SIZE), t.restLine, t.sleepLine, t.hello], []);
  // 198 pt (126 sur petit écran : ≈ 92 pt de corps, ~10 % sous la maquette, même proportion qu'en 390 ; à 150 la bulle
  // ne tiendrait à sa place sous « Garde-robe » pour aucune espèce), chapeau ou non : la bulle reste à sa place si
  // possible (8 pt d'air, `sceneLayout`, jusqu'à 8 % de réduction) ; la taille est fixée une fois par tenue.
  const petSize = small ? 126 : 198;
  return (
    <PetStage
      pet={pet}
      title={pet.name.toUpperCase()}
      gradient={homePanelGradient(pet.species)}
      titleSize={small ? 56 : 66}
      moodLabel={t.mood[mood]}
      speech={speech ?? undefined}
      speechSamples={speechSamples}
      height={height}
      petSize={petSize}
      scene={{ straddle: GAP + GAUGES_HEIGHT + GAP + GLASS_TILE_HEIGHT, careSize: 0 }}
      mood={pose}
      sleep={{ after: sleepAfter, wakeLabel: t.wake, wakeA11y: t.wakeA11y(pet.name), onSleepChange }}
      action={{ label: t.wardrobe, onPress: onWardrobe, accessibilityLabel: t.wardrobeA11y, verre: 'couronne' }}
      reaction={play.reaction}
      reactionKey={play.reactionKey}
      reactionItem={play.reactionItem}
      petLabel={t.petA11yCuddle(pet.name)}
      onPetPress={play.onPetPress}
      lure={lure}
      care={
        <View style={{ alignSelf: 'stretch', paddingTop: GAP, gap: GAP }} pointerEvents="box-none">
          <NeedGauges items={[gauge('hunger', 'faim', pet.needs.hunger), gauge('mood', 'jeu', pet.needs.mood), gauge('energy', 'sommeil', pet.needs.energy)]} />
          <CareBar
            tiles
            actions={TILE_ACTIONS}
            labels={labels}
            available={careAvailable(pet.needs)}
            busy={null}
            selected={last}
            onCare={(a) => {
              setLast(a);
              play.onCare(a);
            }}
            onRefused={play.onRefused}
            lure={lure}
            carry={play.carry}
            extra={<GlassTile icon={<Verre name="couronne" size={48} />} label={t.dress} accessibilityLabel={t.dressA11y(pet.name)} onPress={onWardrobe} />}
          />
        </View>
      }
    />
  );
}
