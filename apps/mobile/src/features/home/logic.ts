/**
 * Accueil (V7-Accueil), ce qui se calcule sans écran ni réseau : la séance du jour vue de l'accueil, la bulle et
 * l'humeur du minimoa, la scène, et le petit moment joué à l'ouverture. Pur : ni
 * horloge, ni aléa (l'heure arrive en paramètre).
 */
import type { CheminMap } from '@blowy/contract';
import { type GradientName, speciesGradient } from '@blowy/tokens';

/** La séance du jour vue de l'accueil : à faire, faite, ou pas encore lue (rien d'inventé). */
export type HomeSeance = 'todo' | 'done' | null;
/** Humeur du minimoa, en un mot sous son nom (jamais de bouderie à l'écran). */
export type HomeMood = 'great' | 'calm' | 'content' | 'thrilled' | 'asleep';
/** Ce que dit la bulle du minimoa : la séance qui attend, « Bien joué. À demain ! », ou « Zzz… ». */
export type HomeBubble = 'questions' | 'done' | 'sleep' | null;

export interface HomeInput {
  /** État du jour de la séance ; null tant qu'il n'est pas lu (ou en erreur). */
  today: CheminMap['today']['state'] | null;
  /** Le minimoa dort (endormi au repos sur l'accueil). */
  asleep: boolean;
  /** Forme du minimoa (`Pet.shape`) : seulement pour l'humeur, jamais une bouderie. */
  shape: string;
}

export interface HomeState {
  seance: HomeSeance;
  bubble: HomeBubble;
  mood: HomeMood;
}

/**
 * L'accueil V7 (V7-Accueil) : trois blocs, toujours dans le même ordre (la scène, la séance du jour, « Ce soir »).
 * La séance est à faire (« Commencer », le seul bouton principal) ou faite (« Séance faite ») ; elle ne bouge pas quand
 * le minimoa s'endort : seules la bulle (« Zzz… ») et l'humeur changent. Une séance bonus ou de révision ne se propose
 * plus sur l'accueil (une séance par jour, pour tous).
 */
export function homeState(i: HomeInput): HomeState {
  const seance: HomeSeance = i.today === 'todo' ? 'todo' : i.today === null ? null : 'done';
  const bubble: HomeBubble = i.asleep ? 'sleep' : seance === 'todo' ? 'questions' : seance === 'done' ? 'done' : null;
  const mood: HomeMood = i.asleep ? 'asleep' : seance === 'todo' ? (i.shape === 'en_forme' ? 'great' : 'calm') : 'content';
  return { seance, bubble, mood };
}

// ── Le panneau du minimoa ─────────────────────────────────────────────────────
/**
 * Panneau de l'accueil : la scène de l'espèce, à sa couleur (§9.13 : Nino corail, Suzie rose, Gaston orange, Pia
 * lavande), encre des scènes dessus dans les deux modes. Jamais un aplat de carte (`accent`) ni le fond (`night`).
 */
export function homePanelGradient(species: keyof typeof speciesGradient): GradientName {
  return speciesGradient[species];
}

// ── Un moment par ouverture ───────────────────────────────────────────────────
/** Au-delà de cette absence, il fait coucou en te revoyant. */
export const HELLO_AFTER_MS = 12 * 3600_000;
/** Au-delà de cette absence, il t'accueille bras ouverts (au lieu du coucou). Jamais de reproche. */
export const WELCOME_AFTER_MS = 3 * 24 * 3600_000;

/**
 * Le petit moment joué à l'ouverture de l'accueil (un seul) : après plus de 3 jours d'absence il t'accueille bras
 * ouverts ; la nuit (`night` : après son premier jour) il bâille, sans s'endormir ; après plus de 12 h il fait
 * coucou ; sinon il arrive en marchant.
 */
export function homeEntrance(o: { last: number | null; now: number; night: boolean }): 'wave' | 'welcome' | 'arrive' | 'yawn' {
  const away = o.last === null ? 0 : o.now - o.last;
  if (away > WELCOME_AFTER_MS) return 'welcome';
  if (o.night) return 'yawn';
  if (away > HELLO_AFTER_MS) return 'wave';
  return 'arrive';
}
