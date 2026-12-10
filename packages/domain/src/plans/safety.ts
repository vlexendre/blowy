/**
 * Règle de confirmation et de sécurité d'une tablée (ADR 0001 §1, maquette §1.4). Une seule fonction de décision,
 * `confirmedSeats`, sans effet de bord ; `confirmTable` y ajoute la règle « une confirmation est acquise ».
 *
 * 1. Jamais une femme ou une personne non binaire seule face à des hommes : tant que ce serait le cas, sa venue attend.
 *    « Je préfère ne pas le dire » n'est jamais protégée et ne compte jamais comme deuxième personne protégée (lecture
 *    stricte décidée : face à elle, une femme seule attend aussi).
 * 2. Un plan ne se confirme jamais sans qui le pose.
 * 3. À deux seulement dans un lieu fermé et fréquenté, pour un début avant 22 h (heure du lieu) ; sinon dès trois.
 *
 * Aucune réponse ne porte la raison d'une attente ni un genre : ces fonctions ne rendent que des identifiants.
 */
import type { MinTable, PlaceKind, SeatGender } from './model';
import { isIndoorBusy } from './model';

/** Heure locale (0 à 23) à partir de laquelle une tablée de deux n'est plus confirmée. */
export const LATE_START_HOUR = 22;

/** Personnes protégées par la règle 1 : femmes et personnes non binaires (aussi le public de « Entre filles »). */
export const isProtected = (g: SeatGender): boolean => g === 'femme' || g === 'non_binaire';

/** « Entre filles » : vu, rejoint et posé seulement par les personnes protégées. */
export const canUseWomenOnly = (g: SeatGender): boolean => isProtected(g);

/** 2 seulement en lieu fermé et fréquenté, pour un début avant 22 h (heure locale) ; sinon 3. Figé à la création. */
export function minTable(kind: PlaceKind, localStartHour: number): MinTable {
  return isIndoorBusy(kind) && localStartHour < LATE_START_HOUR ? 2 : 3;
}

export interface TableSeat {
  userId: string;
  gender: SeatGender;
}

/**
 * Identifiants des places confirmables, [] si le plan ne peut pas être confirmé. `seats` : places actives (en attente
 * ou confirmées), par ordre d'arrivée.
 *
 * (1) si la tablée compte exactement une personne protégée, elle est mise de côté (sa venue attend) ;
 * (2) si qui pose n'est pas dans le reste, rien n'est confirmé ;
 * (3) si le reste compte moins de `minTable` personnes, rien n'est confirmé ;
 * (4) sinon le reste est confirmé.
 */
export function confirmedSeats(i: { hostId: string; minTable: MinTable; seats: readonly TableSeat[] }): string[] {
  const seen = new Set<string>();
  const seats = i.seats.filter((s) => (seen.has(s.userId) ? false : (seen.add(s.userId), true)));
  const protectedSeats = seats.filter((s) => isProtected(s.gender));
  const rest = protectedSeats.length === 1 ? seats.filter((s) => s !== protectedSeats[0]) : seats;
  if (!rest.some((s) => s.userId === i.hostId)) return [];
  if (rest.length < i.minTable) return [];
  return rest.map((s) => s.userId);
}

export interface TableSeatState extends TableSeat {
  /** Place déjà confirmée (`confirmedAt` posé) : elle le reste. */
  confirmed: boolean;
}

export interface TableDecision {
  /** Places à confirmer maintenant (pas encore confirmées). */
  newlyConfirmed: string[];
  /** Toutes les places confirmées après la décision (acquises comprises), par ordre d'arrivée. */
  confirmed: string[];
  /** Places qui attendent encore, par ordre d'arrivée. */
  waiting: string[];
}

/**
 * Applique `confirmedSeats` à une tablée dont certaines places sont déjà confirmées : une confirmation ne se retire
 * jamais (les visages ont été vus). Un départ qui laisse une personne protégée seule ne « dé-confirme » rien ; elle voit
 * la tablée et reste libre de se retirer.
 *
 * Mais personne de nouveau ne rejoint une personne protégée restée seule : si les places actives comptent exactement
 * une personne protégée et qu'elle est déjà confirmée, aucune nouvelle place n'est confirmée (sinon `confirmedSeats`,
 * qui la met de côté, confirmerait des hommes face à elle). Les nouveaux attendent l'arrivée d'une deuxième personne
 * protégée ; alors tout le monde est confirmé. Parade, entre autres, à la complice qui s'assoit pour faire confirmer une
 * femme puis repart avant que des amis de qui pose n'arrivent.
 */
export function confirmTable(i: { hostId: string; minTable: MinTable; seats: readonly TableSeatState[] }): TableDecision {
  const seen = new Set<string>();
  const seats = i.seats.filter((s) => (seen.has(s.userId) ? false : (seen.add(s.userId), true)));
  const protectedSeats = seats.filter((s) => isProtected(s.gender));
  const aloneConfirmed = protectedSeats.length === 1 && protectedSeats[0]?.confirmed === true;
  const now = new Set(aloneConfirmed ? [] : confirmedSeats({ ...i, seats }));
  const confirmed: string[] = [];
  const newlyConfirmed: string[] = [];
  const waiting: string[] = [];
  for (const s of seats) {
    if (s.confirmed) confirmed.push(s.userId);
    else if (now.has(s.userId)) {
      confirmed.push(s.userId);
      newlyConfirmed.push(s.userId);
    } else waiting.push(s.userId);
  }
  return { newlyConfirmed, confirmed, waiting };
}

/** « Tu es » se change au plus une fois tous les 90 jours (limite l'abus d'« Entre filles », ADR §6). */
export const GENDER_CHANGE_DAYS = 90;

export type GenderChangeRefusal = 'seated' | 'too_soon';

/**
 * Peut-on changer « Tu es » ? Jamais avec une place en cours (en attente ou confirmée, à un plan vivant), et pas avant
 * 90 jours après la dernière réponse (`setAt`, null : jamais répondu, donc libre) ; depuis `non_dit`, sans délai. Un même genre renvoyé n'est pas un
 * changement (à l'appelant de ne pas appeler).
 */
export function genderChange(i: { setAt: string | null; now: Date; seated: boolean; from?: SeatGender }): { allowed: true } | { allowed: false; reason: GenderChangeRefusal } {
  if (i.seated) return { allowed: false, reason: 'seated' };
  // Un premier passage depuis « Je préfère ne pas le dire » reste libre (pas de délai).
  if (i.from === 'non_dit') return { allowed: true };
  if (i.setAt !== null && i.now.getTime() - Date.parse(i.setAt) < GENDER_CHANGE_DAYS * 86_400_000) return { allowed: false, reason: 'too_soon' };
  return { allowed: true };
}
