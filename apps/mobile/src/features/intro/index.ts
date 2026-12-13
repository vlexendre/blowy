/** Film d'ouverture (premier lancement) : partition, décision, écran. Le rendu Skia (`IntroFilm`) se charge à la demande. */
export { IntroOverlay, useIntroSplashHold, useWelcomeEntrance } from './IntroOverlay';
export { decideIntro, INTRO_SEEN_KEY, type IntroDecision, type IntroInputs } from './logic';
export { CUES, SCENES, TOTAL_MS } from './partition';
