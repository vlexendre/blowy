/**
 * Plans (docs/adr/0001-plans.md §1) : le modèle. Un plan = un titre libre, un moment (ce soir ou ce week-end), un lieu
 * public pris dans une liste, une tablée de 2 à 6 places (qui pose comprise). Pur : ni horloge, ni aléa.
 *
 * Noms : `Plan` est déjà pris par la formule de Minimoa+ (`billing.ts`) ; l'objet s'appelle donc `PlanModel` ici.
 */
import type { Day } from '../days';
import type { Gender, GeoPoint } from '../vision';
import { ZONE_RADIUS_KM } from '../vision';

// ── Villes ────────────────────────────────────────────────────────────────────
/** Les cinq villes du lancement (décision du fondateur, 7/12/2026). */
export const PLAN_CITIES = ['paris', 'lyon', 'marseille', 'bordeaux', 'lille'] as const;
export type PlanCity = (typeof PLAN_CITIES)[number];
export const isPlanCity = (v: string): v is PlanCity => (PLAN_CITIES as readonly string[]).includes(v);

// ── Lieux ─────────────────────────────────────────────────────────────────────
/**
 * Types de lieux de la liste. Les sept premiers sont des lieux fermés et fréquentés (`isIndoorBusy`) : seuls endroits
 * où une tablée de deux peut être confirmée (règle 3 de la maquette §1.4).
 */
export const PLACE_KINDS = ['bar', 'bistrot', 'cafe', 'restaurant', 'cafe_jeux', 'cinema', 'musee', 'marche', 'parc', 'place', 'balade'] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];
export const INDOOR_BUSY_KINDS: readonly PlaceKind[] = ['bar', 'bistrot', 'cafe', 'restaurant', 'cafe_jeux', 'cinema', 'musee'];
export const isIndoorBusy = (kind: PlaceKind): boolean => INDOOR_BUSY_KINDS.includes(kind);

/** D'où vient un lieu : import OpenStreetMap, équipe, ambassadeur, suggestion (lot 3). */
export const PLACE_SOURCES = ['osm', 'team', 'ambassador', 'suggestion'] as const;
export type PlaceOrigin = (typeof PLACE_SOURCES)[number];
/** Seul un lieu `listed` (relu à la main) est proposé. */
export const PLACE_STATUSES = ['draft', 'listed', 'retired'] as const;
export type PlaceStatus = (typeof PLACE_STATUSES)[number];

export interface Place {
  id: string;
  /** Zone de `quartiers.ts` (`paris-3`, `lyon-4`, `bordeaux`…). */
  zoneId: string;
  city: PlanCity;
  name: string;
  kind: PlaceKind;
  /** Voie sans numéro (« rue de Bretagne ») : jamais d'adresse numérotée. */
  street: string | null;
  point: GeoPoint;
  /** Fuseau du lieu (IANA), `Europe/Paris` pour les cinq villes. */
  timezone: string;
  status: PlaceStatus;
}

// ── Plans ─────────────────────────────────────────────────────────────────────
/**
 * open → confirmed → ended ; open → expired ; open | confirmed → cancelled | removed. `expired`, `cancelled`, `removed`
 * et `ended` sont terminaux (`nextPlanStatus`, rules.ts).
 */
export const PLAN_STATUSES = ['open', 'confirmed', 'ended', 'expired', 'cancelled', 'removed'] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];
export const LIVE_PLAN_STATUSES: readonly PlanStatus[] = ['open', 'confirmed'];
export const TERMINAL_PLAN_STATUSES: readonly PlanStatus[] = ['ended', 'expired', 'cancelled', 'removed'];
export const isPlanTerminal = (s: PlanStatus): boolean => TERMINAL_PLAN_STATUSES.includes(s);

/** Pourquoi un plan s'est arrêté (colonne `plans.end_reason`). */
export const PLAN_END_REASONS = [
  /** Pas confirmé 60 min avant l'heure (écran `pas-assez`). */
  'not_enough',
  /** Qui pose a annulé. */
  'host_cancelled',
  /** Qui pose a été supprimé ou suspendu. */
  'host_gone',
  /** La tablée confirmée est retombée sous 2 avant l'heure. */
  'table_dropped',
  /** Retiré par la modération (titre, lieu, signalements). */
  'moderation',
  /** Heure du plan + 3 h. */
  'over',
] as const;
export type PlanEndReason = (typeof PLAN_END_REASONS)[number];

/** Moment d'un plan, déduit de `localDay`, de l'heure et du jour courant (jamais stocké). */
export const PLAN_MOMENTS = ['tonight', 'weekend'] as const;
export type PlanMoment = (typeof PLAN_MOMENTS)[number];
/** Choix du jour à l'écran « Poser » : « Ce soir », « Samedi », « Dimanche ». */
export const PLAN_DAY_CHOICES = ['tonight', 'saturday', 'sunday'] as const;
export type PlanDayChoice = (typeof PLAN_DAY_CHOICES)[number];

/** Une tablée de 2 à 6 places, qui pose comprise. */
export const PLAN_CAPACITY_MIN = 2;
export const PLAN_CAPACITY_MAX = 6;
export type MinTable = 2 | 3;

export interface PlanModel {
  id: string;
  /** null quand le compte de qui pose a été supprimé (le plan est alors `cancelled`). */
  hostId: string | null;
  placeId: string;
  title: string;
  /** Instant de début (ISO 8601, UTC). */
  startsAt: string;
  /** Jour du plan, heure du lieu. */
  localDay: Day;
  timezone: string;
  capacity: number;
  womenOnly: boolean;
  /** 2 ou 3, figé à la création (`minTable`, safety.ts). */
  minTable: MinTable;
  status: PlanStatus;
}

// ── Places à la tablée ────────────────────────────────────────────────────────
export const SEAT_ROLES = ['host', 'guest'] as const;
export type SeatRole = (typeof SEAT_ROLES)[number];
/** `pending` : assis, venue en attente ; `confirmed` : acquis (jamais retiré) ; `left`, `removed` : plus à la table. */
export const SEAT_STATUSES = ['pending', 'confirmed', 'left', 'removed'] as const;
export type SeatStatus = (typeof SEAT_STATUSES)[number];
export const ACTIVE_SEAT_STATUSES: readonly SeatStatus[] = ['pending', 'confirmed'];
export const isActiveSeat = (s: SeatStatus): boolean => ACTIVE_SEAT_STATUSES.includes(s);

export interface Seat {
  planId: string;
  userId: string;
  role: SeatRole;
  status: SeatStatus;
  joinedAt: string;
  /** Posé une fois, jamais effacé : les visages ont été vus. */
  confirmedAt: string | null;
}

/** La tablée : les places actives, dans l'ordre d'arrivée (première arrivée, première assise). */
export function tableOf<S extends Pick<Seat, 'status' | 'joinedAt'>>(seats: readonly S[]): S[] {
  return seats.filter((s) => isActiveSeat(s.status)).sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
}

/** Genre déclaré (« Tu es ») : celui du profil (`GENDERS`, vision.ts). Jamais affiché, jamais dans une réponse. */
export type SeatGender = Gender;

/** Ressenti du lendemain (« Super », « Sympa », « Bof », « Je n’ai pas pu venir »). */
export const PLAN_FEELINGS = ['super', 'sympa', 'bof', 'absent'] as const;
export type PlanFeeling = (typeof PLAN_FEELINGS)[number];

/** Relecture d'un titre après coup (§5 de l'ADR). */
export const TITLE_REVIEWS = ['pending', 'ok', 'removed'] as const;
export type TitleReview = (typeof TITLE_REVIEWS)[number];

/** Motifs de signalement propres aux plans (à ajouter au contrat des signalements au lot 1). */
export const PLAN_REPORT_REASONS = ['titre', 'lieu_non_public'] as const;
export type PlanReportReason = (typeof PLAN_REPORT_REASONS)[number];

// ── Chat du plan ──────────────────────────────────────────────────────────────
export const PLAN_MESSAGE_AUTHORS = ['user', 'pet', 'system'] as const;
export type PlanMessageAuthor = (typeof PLAN_MESSAGE_AUTHORS)[number];
export const PLAN_MESSAGE_KINDS = ['text', 'event'] as const;
export type PlanMessageKind = (typeof PLAN_MESSAGE_KINDS)[number];
/** Événements écrits dans le chat (la phrase s'écrit à la lecture, dans la langue de chacun). */
export const PLAN_CHAT_EVENTS = ['seat_joined', 'seat_left', 'confirmed', 'icebreaker', 'day_of'] as const;
export type PlanChatEvent = (typeof PLAN_CHAT_EVENTS)[number];

// ── Les cinq questions ────────────────────────────────────────────────────────
/**
 * Les cinq questions de l'inscription (maquette §3.12), deux choix chacune. Les textes vivent dans `packages/content` ;
 * la question du jour (lot 2) a ses propres identifiants.
 */
export const TASTE_QUESTIONS = {
  /** « Ce soir, tu as envie de quoi ? » */
  envie: ['verre', 'activite'],
  /** « À une table de six, tu fais quoi ? » */
  table: ['lance', 'ecoute'],
  /** « Ton quartier, tu le connais comment ? » */
  quartier: ['par_coeur', 'arrive'],
  /** « Un inconnu te parle de sa passion pour les trains. » */
  curiosite: ['tout_savoir', 'sortie'],
  /** « Un bon plan, ça finit quand ? » */
  fin: ['tot', 'on_verra'],
} as const;
export type TasteQuestionId = keyof typeof TASTE_QUESTIONS;
export const TASTE_QUESTION_IDS = Object.keys(TASTE_QUESTIONS) as TasteQuestionId[];
export const TASTE_SOURCES = ['onboarding', 'daily'] as const;
export type TasteSource = (typeof TASTE_SOURCES)[number];
export const isTasteChoice = (question: string, choice: string): boolean =>
  question in TASTE_QUESTIONS && (TASTE_QUESTIONS[question as TasteQuestionId] as readonly string[]).includes(choice);
/** Les cinq questions ont-elles toutes une réponse ? */
export const tastesDone = (answered: readonly string[]): boolean => TASTE_QUESTION_IDS.every((q) => answered.includes(q));

// ── Distance ──────────────────────────────────────────────────────────────────
/** Bandes de distance montrées avant confirmation : « Dans ton quartier », « À moins de 5 km », « Autour de toi ». */
export const DISTANCE_BANDS = ['quartier', 'moins_5km', 'autour'] as const;
export type DistanceBand = (typeof DISTANCE_BANDS)[number];
export const NEAR_BAND_KM = 5;
export function distanceBand(km: number): DistanceBand {
  if (km <= ZONE_RADIUS_KM) return 'quartier';
  return km < NEAR_BAND_KM ? 'moins_5km' : 'autour';
}
