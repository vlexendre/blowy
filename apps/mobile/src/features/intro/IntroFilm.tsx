/**
 * Le film d'ouverture assemblé : chaque élément de la partition devient un composant du kit (`@blowy/ui`, film),
 * dans l'ordre de la partition (les derniers par-dessus), tous calés sur l'horloge `clock`.
 */
import { Button, FilmFlood, FilmGlow, FilmLines, FilmPet, FilmRise, FilmSlam, FilmTemplate, FilmText, FilmTicker } from '@blowy/ui';
import { space, themes } from '@blowy/tokens';
import type { SharedValue } from 'react-native-reanimated';

import { intro } from '@/locales/intro';
import { onboarding } from '@/locales/onboarding';

import { BUTTON_AT, CUES, FADE_OUT, type IntroCue } from './partition';
import { introPoseImage } from './preload';

const white = themes.dark.encre;
/**
 * Sous le bouton de la bienvenue : « J’ai déjà un compte » (44 pt), la mention d'âge (une ligne de 18 pt) et leurs
 * deux écarts (4 pt) ; « Commencer » du film se pose à la même place, et le fondu enchaîné ne le fait pas sauter.
 */
const WELCOME_BELOW_BUTTON = space.xs + 44 + space.xs + 18;

function Cue({ cue }: { cue: IntroCue }) {
  switch (cue.kind) {
    case 'flood':
      return <FilmFlood from={cue.from} to={cue.to} color={cue.color} />;
    case 'glow':
      return <FilmGlow kind={cue.glow} color={cue.color} size={cue.size} strength={cue.strength} track={cue.track} pulse={cue.pulse} />;
    case 'type':
      return <FilmText text={intro[cue.text]} from={cue.from} to={cue.to} unit={cue.unit} step={cue.step} y={cue.y} size={cue.size} exit={cue.exit} color={white} />;
    case 'slam':
      return <FilmSlam text={intro[cue.text]} from={cue.from} to={cue.to} entry={cue.entry} color={cue.color} y={cue.y} max={cue.max} />;
    case 'ticker':
      return <FilmTicker text={intro[cue.text]} from={cue.from} to={cue.to} color={cue.color} />;
    case 'lines':
      return <FilmLines lines={intro[cue.text]} from={cue.from} step={cue.step} to={cue.to} color={cue.color} y={cue.y} max={cue.max} fit={cue.fit} />;
    case 'pet':
      return (
        <FilmPet
          poses={cue.poses.map((p) => ({ t: p.t, source: introPoseImage(cue.species, p.pose), flip: p.flip }))}
          size={cue.size}
          track={cue.track}
          breathe={cue.breathe}
          sway={cue.sway}
          landings={cue.landings}
          halo={cue.halo}
        />
      );
  }
}

export interface IntroFilmProps {
  clock: SharedValue<number>;
  presence: SharedValue<number>;
  /** « Commencer » est monté : il devient touchable (et atteignable par VoiceOver). */
  buttonReady: boolean;
  onSkip: () => void;
  onStart: () => void;
}

export function IntroFilm({ clock, presence, buttonReady, onSkip, onStart }: IntroFilmProps) {
  return (
    <FilmTemplate
      clock={clock}
      presence={presence}
      fadeOut={FADE_OUT}
      label={intro.label}
      skipLabel={intro.skip}
      onSkip={onSkip}
      footerBelow={WELCOME_BELOW_BUTTON}
      footer={
        <FilmRise from={BUTTON_AT} interactive={buttonReady}>
          <Button label={onboarding.welcome.create} onPress={onStart} />
        </FilmRise>
      }
    >
      {CUES.map((cue, i) => (
        <Cue key={i} cue={cue} />
      ))}
    </FilmTemplate>
  );
}
