import type { Pet } from '@blowy/contract';
import { CARE_ACTIONS } from '@blowy/domain';
import { CareBar, formBodyPose, PetStage, usePetLure } from '@blowy/ui';
import { useMemo } from 'react';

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
 */
/** Jauge d'un besoin sous son soin (W-Soin : faim, jeu, sommeil, remplies au geste). */
const level = (need: 'hunger' | 'mood' | 'energy', value: number) => {
  const v = Math.round(Math.max(0, Math.min(100, value)));
  return { value: v, accessibilityLabel: t.needA11y(needLabel[need]?.name ?? need, v) };
};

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
  // Tuiles de verre des soins (W-Accueil) : 68 pt (52 sur petit écran).
  const careSize = small ? 52 : 68;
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
      scene={{ straddle: small ? 28 : 54, careSize }}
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
        <CareBar
          row
          hideLabels={small}
          actions={CARE_ACTIONS}
          labels={careLabel}
          available={careAvailable(pet.needs)}
          size={careSize}
          busy={null}
          onCare={play.onCare}
          onRefused={play.onRefused}
          lure={lure}
          carry={play.carry}
          levels={{
            feed: level('hunger', pet.needs.hunger),
            play: level('mood', pet.needs.mood),
            nap: level('energy', pet.needs.energy),
          }}
        />
      }
    />
  );
}
