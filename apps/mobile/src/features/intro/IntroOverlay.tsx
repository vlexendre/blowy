/**
 * Film d'ouverture, posé par-dessus la pile d'écrans (racine) : au premier lancement d'une personne non connectée,
 * l'app s'ouvre sur la bienvenue, et le film la recouvre. Il part de l'image du lancement (la nuit, le point jaune).
 * À la fin, il ne la remplace pas par une imitation : il compose le vrai écran Bienvenue, qui est dessous (entrée
 * pilotée par l'horloge du film, `useWelcomeEntrance`), efface son propre fond, et se retire sans qu'un pixel change.
 * « Passer » pose la bienvenue d'un coup et efface le film ; le bouton « Commencer » touché est celui de la bienvenue.
 */
import { haptic, useReducedMotion, type WelcomeEntrance } from '@blowy/ui';
import { eased, FilmTemplate } from '@blowy/ui';
import type { FilmFaces, FilmImages } from '@blowy/ui/film-skia';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { Component, type ComponentType, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { cancelAnimation, Easing, ReduceMotion, type SharedValue, useAnimatedReaction, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { create } from 'zustand';

import { useSession } from '@/core';
import { signedOutStart, useDraftHydrated } from '@/features/onboarding';
import { intro } from '@/locales/intro';

import { DECIDE_TIMEOUT_MS, decideIntro, INTRO_SEEN_KEY, PRELOAD_TIMEOUT_MS, shouldRemember, START_DELAY_MS } from './logic';
import { HITS, SKIP_FADE, TOTAL_MS, WELCOME } from './partition';
import { loadSkia } from './skia';

interface IntroState {
  /** L'écran de lancement natif reste affiché tant que le film n'a pas décidé (et, s'il joue, chargé ce qu'il dessine). */
  hold: boolean;
  /** Entrée de la bienvenue pilotée par le film ; gardée après le film (tout à 1 : l'écran du repos). */
  entrance: WelcomeEntrance | undefined;
  release: () => void;
}

const useIntroStore = create<IntroState>((set) => ({ hold: true, entrance: undefined, release: () => set({ hold: false }) }));

/** Vrai tant que l'écran de lancement doit rester affiché pour le film (lu par la racine, `app/_layout.tsx`). */
export const useIntroSplashHold = (): boolean => useIntroStore((s) => s.hold);

/** Entrée de la bienvenue quand le film la compose ; `undefined` sinon (entrée habituelle). */
export const useWelcomeEntrance = (): WelcomeEntrance | undefined => useIntroStore((s) => s.entrance);

/**
 * Garde du film : une erreur pendant son dessin (Skia, caractères, images) ne doit jamais fermer l'app. Le film
 * disparaît et la bienvenue, déjà dessous, reste telle quelle.
 */
class FilmGuard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Phase = 'deciding' | 'loading' | 'ready' | 'playing' | 'leaving' | 'gone';

/** Module du film (Skia), chargé à la demande : sur le web, il ne doit pas être évalué avant CanvasKit. */
type FilmModule = typeof import('./IntroFilm');
interface Loaded {
  Stage: ComponentType<{ faces: FilmFaces; images: FilmImages }>;
  faces: FilmFaces;
  images: FilmImages;
}

function useSeenFlag(): boolean | null {
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(INTRO_SEEN_KEY)
      .then((v) => alive && setSeen(v === '1'))
      .catch(() => alive && setSeen(true));
    return () => {
      alive = false;
    };
  }, []);
  return seen;
}

/** Progression d'un élément de la bienvenue à l'instant `t` (ressort : dépasse un peu, puis se pose à 1). */
function step(t: number, from: number, duration: number, finish: number, ease: 'out' | 'spring'): number {
  'worklet';
  const p = t < from ? 0 : t >= from + duration ? 1 : eased(ease, (t - from) / duration, duration);
  return Math.max(p, finish);
}

/** Progressions de la bienvenue tirées de l'horloge du film (`finish` : « Passer », tout se pose). */
function useEntrance(clock: SharedValue<number>, finish: SharedValue<number>) {
  const W = WELCOME;
  const halo = useDerivedValue(() => step(clock.value, W.halo.from, W.halo.duration, finish.value, 'out'));
  const hero = useDerivedValue(() => step(clock.value, W.pets[0].from, W.pets[0].duration, finish.value, 'spring'));
  const left = useDerivedValue(() => step(clock.value, W.pets[1].from, W.pets[1].duration, finish.value, 'spring'));
  const right = useDerivedValue(() => step(clock.value, W.pets[2].from, W.pets[2].duration, finish.value, 'spring'));
  const titleHit = useDerivedValue(() => {
    const t = clock.value;
    if (finish.value >= 1) return 0;
    let k = 0;
    for (const at of W.titleLines) if (t >= at && t < at + 300) k = Math.exp(-(t - at) / 70) * Math.cos(((t - at) * 2 * Math.PI) / 220);
    return k;
  });
  const subtitle = useDerivedValue(() => step(clock.value, W.subtitle.from, W.subtitle.duration, finish.value, 'out'));
  const primary = useDerivedValue(() => step(clock.value, W.primary.from, W.primary.duration, finish.value, 'spring'));
  const secondary = useDerivedValue(() => step(clock.value, W.secondary.from, W.secondary.duration, finish.value, 'out'));
  const note = useDerivedValue(() => step(clock.value, W.note.from, W.note.duration, finish.value, 'out'));
  return useMemo(
    () => ({ halo, pets: [hero, left, right] as const, petsFrom: W.petsFrom, titleHit, subtitle, primary, secondary, note }),
    [halo, hero, left, right, titleHit, subtitle, primary, secondary, note, W.petsFrom],
  );
}

export function IntroOverlay() {
  const seen = useSeenFlag();
  const session = useSession();
  const draftReady = useDraftHydrated();
  const reducedMotion = useReducedMotion();
  const path = usePathname();
  const release = useIntroStore((s) => s.release);
  const [phase, setPhase] = useState<Phase>('deciding');
  const [timedOut, setTimedOut] = useState(false);
  const [interactive, setInteractive] = useState(true);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const clock = useSharedValue(0);
  const presence = useSharedValue(1);
  const finish = useSharedValue(0);
  const entrance = useEntrance(clock, finish);

  const sessionState = session === undefined ? 'unknown' : session === null ? 'none' : 'signedIn';
  const decision = useMemo(() => {
    const d = decideIntro({ seen, session: sessionState, draftReady, startsAtWelcome: draftReady && signedOutStart() === '/(onboarding)/welcome', reducedMotion, path });
    return d === 'wait' && timedOut ? 'skip' : d;
  }, [seen, sessionState, draftReady, reducedMotion, path, timedOut]);

  const setWords = useCallback((words: number | undefined) => {
    const current = useIntroStore.getState().entrance;
    if (current && current.titleWords !== words) useIntroStore.setState({ entrance: { ...current, titleWords: words } });
  }, []);

  // Une décision, une seule fois : la suite (connexion pendant le film…) ne relance rien.
  useEffect(() => {
    if (phase !== 'deciding') return;
    if (decision === 'wait') {
      const timer = setTimeout(() => setTimedOut(true), DECIDE_TIMEOUT_MS);
      return () => clearTimeout(timer);
    }
    if (shouldRemember(decision, sessionState)) void AsyncStorage.setItem(INTRO_SEEN_KEY, '1').catch(() => undefined);
    if (decision === 'skip') {
      setPhase('gone');
      release();
      return;
    }
    // La bienvenue, dessous, attend d'être composée par le film (tout à 0, titre vide).
    useIntroStore.setState({ entrance: { ...entrance, titleWords: 0 } });
    setPhase('loading');
  }, [phase, decision, sessionState, release, entrance]);

  // Skia (CanvasKit sur le web), caractères et images du film, chargés sous l'écran de lancement.
  useEffect(() => {
    if (phase !== 'loading') return;
    let alive = true;
    const work = (async () => {
      await loadSkia();
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const film = require('./IntroFilm') as FilmModule;
      const assets = await film.loadFilmAssets();
      return { Stage: film.IntroFilmStage, ...assets };
    })();
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), PRELOAD_TIMEOUT_MS));
    void Promise.race([work, timeout])
      .catch(() => null)
      .then((result) => {
        if (!alive) return;
        if (!result) {
          // Rien à dessiner à temps (ou une erreur) : pas de film, la bienvenue telle quelle.
          finish.value = 1;
          setWords(undefined);
          setPhase('gone');
          release();
          return;
        }
        setLoaded(result);
        setPhase('ready');
      });
    return () => {
      alive = false;
    };
  }, [phase, release, finish, setWords]);

  // La toile est montée sous l'écran de lancement : on le retire (même image : la nuit, le point), puis l'horloge part.
  useEffect(() => {
    if (phase !== 'ready') return;
    const shown = setTimeout(release, 120);
    const start = setTimeout(() => setPhase('playing'), 120 + START_DELAY_MS);
    return () => {
      clearTimeout(shown);
      clearTimeout(start);
    };
  }, [phase, release]);

  const close = useCallback(() => {
    finish.value = 1;
    setWords(undefined);
    setPhase('gone');
  }, [finish, setWords]);

  useEffect(() => {
    if (phase !== 'playing') return;
    clock.value = withTiming(TOTAL_MS, { duration: TOTAL_MS, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (done) => {
      if (done) scheduleOnRN(close);
    });
  }, [phase, clock, close]);

  // Toucher sur les claques et la rencontre ; titre de la bienvenue ligne à ligne ; touchers rendus à la bienvenue.
  useAnimatedReaction(
    () => clock.value,
    (t, prev) => {
      if (prev === null) return;
      for (const hit of HITS) if (prev < hit && t >= hit) scheduleOnRN(haptic, 'medium');
      const lines = WELCOME.titleLines;
      for (let i = 0; i < lines.length; i++) {
        if (prev < lines[i]! && t >= lines[i]!) scheduleOnRN(setWords, i + 1 >= lines.length ? undefined : i + 1);
      }
      if (prev < WELCOME.touch && t >= WELCOME.touch) scheduleOnRN(setInteractive, false);
    },
  );

  // Le film a échoué en se dessinant : la bienvenue telle quelle, l'écran de lancement retiré.
  const failed = useCallback(() => {
    cancelAnimation(clock);
    close();
    release();
  }, [clock, close, release]);

  const skip = useCallback(() => {
    setPhase('leaving');
    setWords(undefined);
    finish.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never });
    presence.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }, (done) => {
      if (done) scheduleOnRN(close);
    });
  }, [presence, finish, close, setWords]);

  useEffect(() => {
    if (phase === 'gone') cancelAnimation(clock);
  }, [phase, clock]);

  if (phase === 'deciding' || phase === 'loading' || phase === 'gone' || !loaded) return null;
  const { Stage, faces, images } = loaded;
  return (
    <FilmGuard onError={failed}>
      <FilmTemplate
        clock={clock}
        presence={presence}
        reveal={WELCOME.reveal}
        skipFade={SKIP_FADE}
        interactive={interactive && phase !== 'leaving'}
        label={intro.label}
        skipLabel={intro.skip}
        onSkip={skip}
      >
        <Stage faces={faces} images={images} />
      </FilmTemplate>
    </FilmGuard>
  );
}
