/**
 * Quand jouer le film d'ouverture : une seule fois par appareil (mémorisé localement), au premier lancement d'une
 * personne qui n'est pas connectée et qui arrive sur la bienvenue ; jamais avec « Réduire les animations », jamais
 * par-dessus un lien ouvert (invitation, groupe…) ni une inscription déjà commencée. Pur : testé sans l'app.
 */

/** Clé locale (AsyncStorage, localStorage sur le web) : `1` une fois le film joué, ou la personne déjà connectée. */
export const INTRO_SEEN_KEY = 'blowy.intro.vu';

export interface IntroInputs {
  /** Film déjà vu sur cet appareil ; `null` : pas encore relu. */
  seen: boolean | null;
  /** Session : `unknown` tant qu'elle n'est pas relue. */
  session: 'unknown' | 'none' | 'signedIn';
  /** Le brouillon d'inscription est relu (pour savoir si une inscription est en cours). */
  draftReady: boolean;
  /** Sans session, l'app part vers la bienvenue (aucune inscription commencée à reprendre). */
  startsAtWelcome: boolean;
  /** « Réduire les animations » est actif. */
  reducedMotion: boolean;
  /** Écran ouvert au lancement (`/` ou `/welcome` : lancement normal ; autre : un lien). */
  path: string;
}

export type IntroDecision = 'wait' | 'play' | 'skip';

const LAUNCH_PATHS = ['/', '/welcome'];

export function decideIntro(i: IntroInputs): IntroDecision {
  if (i.seen === null) return 'wait';
  if (i.seen) return 'skip';
  if (i.session === 'unknown') return 'wait';
  if (i.session === 'signedIn') return 'skip';
  if (i.reducedMotion) return 'skip';
  if (!LAUNCH_PATHS.includes(i.path)) return 'skip';
  if (!i.draftReady) return 'wait';
  return i.startsAtWelcome ? 'play' : 'skip';
}

/**
 * Faut-il retenir que le film est vu ? Dès qu'il commence (il ne revient pas si l'app est quittée en route), et pour
 * une personne connectée (après une mise à jour, elle ne le verra pas en se déconnectant plus tard).
 */
export function shouldRemember(decision: IntroDecision, session: IntroInputs['session']): boolean {
  return decision === 'play' || session === 'signedIn';
}

/** Au-delà, on n'attend plus (session ou brouillon trop longs à relire) : pas de film, l'app s'ouvre. */
export const DECIDE_TIMEOUT_MS = 4_000;
/** Chargement de ce que le film dessine (Skia, caractères, images) : au-delà, pas de film, la bienvenue telle quelle. */
export const PRELOAD_TIMEOUT_MS = 5_000;
/** Temps laissé à l'écran de lancement natif pour s'effacer avant la première image qui bouge. */
export const START_DELAY_MS = 250;
