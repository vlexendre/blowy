/**
 * Film d'ouverture, posé par-dessus la pile d'écrans (racine) : au premier lancement d'une personne non connectée,
 * l'app s'ouvre sur la bienvenue, et le film la recouvre. Il part de l'image du lancement (la nuit, le point jaune),
 * puis se fond dans la bienvenue déjà là, en dessous : pas de navigation, pas de saut. « Passer » l'efface aussitôt ;
 * « Commencer » (à la fin) ouvre la création du minimoa, comme celui de la bienvenue.
 */
import { haptic, useReducedMotion } from '@blowy/ui';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, usePathname } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cancelAnimation, Easing, ReduceMotion, useAnimatedReaction, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { create } from 'zustand';

import { useSession } from '@/core';
import { signedOutStart, useDraftHydrated } from '@/features/onboarding';

import { IntroFilm } from './IntroFilm';
import { DECIDE_TIMEOUT_MS, decideIntro, INTRO_SEEN_KEY, PRELOAD_TIMEOUT_MS, shouldRemember, START_DELAY_MS } from './logic';
import { BUTTON_AT, HITS, PET_POSES_USED, TOTAL_MS } from './partition';
import { introPoseImage, preloadImages } from './preload';

/** L'écran de lancement natif reste affiché tant que le film n'a pas décidé (et, s'il joue, préchargé ses images). */
const useIntroStore = create<{ hold: boolean; release: () => void }>((set) => ({ hold: true, release: () => set({ hold: false }) }));

/** Vrai tant que l'écran de lancement doit rester affiché pour le film (lu par la racine, `app/_layout.tsx`). */
export const useIntroSplashHold = (): boolean => useIntroStore((s) => s.hold);

type Phase = 'deciding' | 'loading' | 'playing' | 'leaving' | 'gone';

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

export function IntroOverlay() {
  const seen = useSeenFlag();
  const session = useSession();
  const draftReady = useDraftHydrated();
  const reducedMotion = useReducedMotion();
  const path = usePathname();
  const release = useIntroStore((s) => s.release);
  const [phase, setPhase] = useState<Phase>('deciding');
  const [timedOut, setTimedOut] = useState(false);
  const [buttonReady, setButtonReady] = useState(false);
  const clock = useSharedValue(0);
  const presence = useSharedValue(1);

  const sessionState = session === undefined ? 'unknown' : session === null ? 'none' : 'signedIn';
  const decision = useMemo(() => {
    const d = decideIntro({ seen, session: sessionState, draftReady, startsAtWelcome: draftReady && signedOutStart() === '/(onboarding)/welcome', reducedMotion, path });
    return d === 'wait' && timedOut ? 'skip' : d;
  }, [seen, sessionState, draftReady, reducedMotion, path, timedOut]);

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
    setPhase('loading');
  }, [phase, decision, sessionState, release]);

  // Images du film chargées et décodées sous l'écran de lancement ; la première image du film est celle du lancement :
  // on la découvre, puis l'horloge part.
  useEffect(() => {
    if (phase !== 'loading') return;
    let alive = true;
    void preloadImages(
      PET_POSES_USED.map((p) => introPoseImage(p.species, p.pose)),
      PRELOAD_TIMEOUT_MS,
    ).then(() => {
      if (!alive) return;
      release();
      setPhase('playing');
    });
    return () => {
      alive = false;
    };
  }, [phase, release]);

  const close = useCallback(() => setPhase('gone'), []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setTimeout(() => {
      clock.value = withTiming(TOTAL_MS, { duration: TOTAL_MS, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (done) => {
        if (done) scheduleOnRN(close);
      });
    }, START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [phase, clock, close]);

  // Toucher sur les claques et la rencontre ; « Commencer » devient touchable une fois monté.
  useAnimatedReaction(
    () => clock.value,
    (t, prev) => {
      if (prev === null) return;
      for (const hit of HITS) if (prev < hit && t >= hit) scheduleOnRN(haptic, 'medium');
      if (prev < BUTTON_AT && t >= BUTTON_AT) scheduleOnRN(setButtonReady, true);
    },
  );

  const leave = useCallback(
    (then?: () => void) => {
      setPhase('leaving');
      presence.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never }, (done) => {
        if (done) scheduleOnRN(close);
      });
      then?.();
    },
    [presence, close],
  );

  useEffect(() => {
    if (phase === 'gone') cancelAnimation(clock);
  }, [phase, clock]);

  if (phase === 'deciding' || phase === 'gone') return null;
  return (
    <IntroFilm
      clock={clock}
      presence={presence}
      buttonReady={buttonReady && phase === 'playing'}
      onSkip={() => leave()}
      onStart={() => leave(() => router.push('/(onboarding)/craft'))}
    />
  );
}
