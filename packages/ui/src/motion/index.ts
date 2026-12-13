/**
 * Mouvement (docs/MOTION.md) : primitives d'animation et pets qui jouent avec l'écran.
 * Les primitives n'importent que `lib/`, `theme` et l'atome `Text` ; les pets (`pets/`) s'appuient sur les atomes.
 */
export { Appear, type AppearFrom, type AppearProps, resetAppearMemory, Stagger, staggerDelay, type StaggerProps } from './Appear';
export { Burst, type BurstKind, type BurstProps } from './Burst';
export { CountUp, type CountUpProps } from './CountUp';
export {
  type FlightOptions,
  HostPortal,
  type HostBurstOptions,
  type Measurable,
  type MeasurableNode,
  measureInWindow,
  MotionHost,
  type MotionHostProps,
  type Rect,
  useBurst,
  useFlyTo,
  useMotionHost,
} from './MotionHost';
export { PopIn, type PopInProps, Pulse, type PulseProps, Shake, type ShakeHandle, type ShakeProps } from './PopIn';
export { useReveal, type RevealOptions } from './reveal';
export { NAMED_MOTIONS, type NamedMotion, namedMotion } from './named';
export { MASCOT_LOAD_TIMEOUT_MS, MASCOT_MOMENTS, type MascotMoment, type MascotModeInput, type MascotSource, mascotEvent, mascotMode, mascotMomentFor } from './mascot';
export { currentMinute, hashString, isNight, makeSeed, mulberry32, type Seed, useSeed } from './seed';
export { AWAKE_FIRST_MS, IDLE_SLEEP_MS, type PetSleep, type PetSleepInput, petSleep } from './sleep';
export { Shimmer, type ShimmerProps } from './Shimmer';
export { TypingDots, type TypingDotsProps } from './TypingDots';
export { HelloPeek, type HelloPeekProps, useHelloWave } from './pets/HelloPeek';
export { PetEntrance, type PetEntranceProps } from './pets/PetEntrance';
export { KeyboardPeek, type KeyboardPeekProps } from './pets/KeyboardPeek';
export { PetActor, type PetActorHandle, type PetActorProps, type PetActorReaction, type PetTouch } from './pets/PetActor';
export { type PeekEdge, type PeekSafeArea, PetPeek, type PetPeekProps } from './pets/PetPeek';
export { PetRefresh, type PetRefreshProps, type PetRefreshScroll } from './pets/PetRefresh';
export { lureHits, type PetLure, usePetLure } from './pets/lure';
export { claimHelloPeek, claimTabPeek, decideHelloPeek, decideTabPeek, newPeekBudget, PEEK_RULES, type PeekBudget, resetPeekBudget } from './pets/peekBudget';
export {
  ease,
  fadeTo,
  MotionFocus,
  type MotionFocusProps,
  MotionProvider,
  type MotionProviderProps,
  pressScaleFor,
  springs,
  useAnimatedNumber,
  type AnimatedNumberOptions,
  useFocusPause,
  useForeground,
  useLoop,
  useMotionActive,
  usePressFeedback,
  useReducedMotion,
} from '../lib/motion';
export { haptic, hapticFor, type HapticKind, type HapticMoment } from '../lib/haptics';
export { ScrollLockProvider, useScrollLock } from '../lib/scroll-lock';
export { DrawnCheck, type DrawnCheckProps } from './DrawnCheck';
export { FanIn, type FanInProps } from './FanIn';
export { markOnce, seenOnce, useFirstTime } from './once';
export { type RippleOptions, useRipple, useRippleAnchor } from './Ripple';
export { type PetBumpOptions, usePetBump } from './pets/PetBump';
export { useTypingPause } from './typing';
export { PetRise, type PetRiseGesture, type PetRiseProps } from './pets/PetRise';
export { type SceneStepsOptions, useSceneSteps } from './scene';
export { flameScale, StreakFlame, type StreakFlameProps } from './pets/StreakFlame';
export { FlyingStar, type FlyingStarProps } from './FlyingStar';
export { RollingNumber, type RollingNumberProps } from './RollingNumber';
export { impactsBefore, MAX_FLYING_STARS, STARS_MAX_MS, STARS_MIN_MS, starsTimeline, type StarsTimeline, totalAfter, within } from './starsTimeline';
export * from './film';
