/**
 * Ports du module « Plans » (docs/adr/0001-plans.md §3 et §4). Lot 0 : les dépôts et leurs adaptateurs mémoire ;
 * les adaptateurs Supabase, les cas d'usage (`PlanTable`, `PosePlan`, `JoinPlan`…), le contrôleur et `PlanJobs`
 * arrivent au lot 1.
 *
 * Les règles (confirmation, sécurité, quotas, fenêtres) restent dans `@blowy/domain` (`plans/`) : ces dépôts ne
 * garantissent que ce que la base garantit (capacité et unicité d'une place, version de la tablée).
 */
import type { PlanTitleVerdict } from '@blowy/domain';
import type {
  Day,
  MinTable,
  PlaceKind,
  PlaceOrigin,
  PlaceStatus,
  PlanChatEvent,
  PlanEndReason,
  PlanFeeling,
  PlanMessageAuthor,
  PlanMessageKind,
  PlanModel,
  PlanStatus,
  Seat,
  SeatRole,
  SeatStatus,
  TasteSource,
  TitleReview,
} from '@blowy/domain';

// ── Lieux ──────────────────────────────────────────────────────────────────
/** Ligne de `places`. (`PlaceRecord` est déjà le nom des positions de la vision.) */
export interface PlanPlaceRecord {
  id: string;
  zoneId: string;
  /** Commune (slug : `paris`, `saint-etienne`) ; les cinq villes de lancement gardent leur identifiant. */
  city: string;
  /** Département (code INSEE : `75`, `2A`, `974`) ; absent ou null pour une ancienne ligne sans département. */
  departement?: string | null;
  name: string;
  kind: PlaceKind;
  street: string | null;
  lat: number;
  lng: number;
  /** `cellOf` du point. */
  cell: string;
  timezone: string;
  source: PlaceOrigin;
  sourceRef: string | null;
  status: PlaceStatus;
  reviewedAt: string | null;
  /** E-mail de la personne de l'équipe qui a relu. */
  reviewedBy: string | null;
  createdAt: string;
  /** « Proposer un lieu » : qui l'a proposé (jamais montré à l'équipe), et son mot. */
  proposedBy?: string | null;
  note?: string | null;
}

/** Filtre de la vue « Lieux » : une ville, un département, un type (au moins une ville ou un département). */
export interface PlaceFilter {
  city?: string | null;
  departement?: string | null;
  kind?: PlaceKind | null;
}

/** Ligne de `open_cities` (villes connues, ouvertes ou non). */
export interface OpenCityRecord {
  id: string;
  name: string;
  departement: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  open: boolean;
  openedAt: string | null;
  openedBy: string | null;
  createdAt: string;
}

export interface OpenCitiesRepository {
  listAll(): Promise<OpenCityRecord[]>;
  find(id: string): Promise<OpenCityRecord | null>;
  /** Crée la ville si elle n'existe pas (sans l'ouvrir) ; rend la ligne. */
  ensure(city: Omit<OpenCityRecord, 'open' | 'openedAt' | 'openedBy'>): Promise<OpenCityRecord>;
  /** Ouvre ou ferme ; rend la ligne, ou null si la ville n'existe pas. */
  setOpen(id: string, open: boolean, by: string, at: string): Promise<OpenCityRecord | null>;
}

/** Ce que l'équipe peut corriger d'un lieu avant de le valider. */
export type PlacePatch = Partial<Pick<PlanPlaceRecord, 'name' | 'kind' | 'street'>>;

export interface PlacesRepository {
  /**
   * Ajoute un lieu ; si `(source, sourceRef)` existe déjà (import rejoué), rien n'est écrit et la ligne existante est
   * rendue.
   */
  add(place: PlanPlaceRecord): Promise<PlanPlaceRecord>;
  find(id: string): Promise<PlanPlaceRecord | null>;
  findMany(ids: readonly string[]): Promise<PlanPlaceRecord[]>;
  /** Lieux `listed` des cellules données, dont le nom contient `q` (sans accents ni casse), par nom. */
  searchListed(cells: readonly string[], q: string | null, limit: number): Promise<PlanPlaceRecord[]>;
  /** Lieux d'une zone dans un statut (vue « Lieux » de l'administration), par nom. */
  listByZone(zoneId: string, status: PlaceStatus, limit: number): Promise<PlanPlaceRecord[]>;
  /** Relecture : `listed` ou `retired`, avec qui et quand. Rend le nombre de lieux changés. */
  review(ids: readonly string[], status: PlaceStatus, by: string, at: string): Promise<number>;
  /**
   * Vue « Lieux » : lieux d'une ville ou d'un département (au moins l'un des deux), d'un type si donné, dans un statut
   * (les propositions d'abord, puis par nom), `q` sur le nom.
   */
  listFiltered(filter: PlaceFilter, status: PlaceStatus, q: string | null, limit: number): Promise<PlanPlaceRecord[]>;
  /** Nombre de lieux du filtre par statut. */
  countFiltered(filter: PlaceFilter): Promise<Record<PlaceStatus, number>>;
  /** Points des lieux validés d'une ville (centre et rayon d'une ville à ouvrir), `limit` au plus. */
  listedPointsOfCity(city: string, limit: number): Promise<{ lat: number; lng: number; departement: string | null }[]>;
  /** Villes qui ont des lieux, avec leur département et le nombre de lieux validés (villes à ouvrir), les plus riches d'abord. */
  cityCandidates(limit: number): Promise<{ city: string; departement: string | null; listed: number; draft: number }[]>;
  /** Corrige un lieu (nom, type, rue). Rend le lieu, ou null s'il n'existe pas. */
  update(id: string, patch: PlacePatch): Promise<PlanPlaceRecord | null>;
  /** Propositions d'une personne depuis `since` (limite par jour). */
  countProposedSince(userId: string, since: string): Promise<number>;
  /** « Proposer un lieu » sous verrou par personne : écrit le lieu seulement s'il reste de la place sous `max` depuis `since`. */
  proposeChecked(place: PlanPlaceRecord, since: string, max: number): Promise<'created' | 'limit'>;
}

// ── Plans ──────────────────────────────────────────────────────────────────
export interface PlanRecord extends PlanModel {
  zoneId: string;
  cell: string;
  minTable: MinTable;
  endReason: PlanEndReason | null;
  seatsVersion: number;
  titleReview: TitleReview;
  titleRisk: number;
  titleReviewedAt: string | null;
  titleReviewedBy: string | null;
  shareCode: string | null;
  confirmedAt: string | null;
  endedAt: string | null;
  afterNotifiedAt: string | null;
  chatErasedAt: string | null;
  tookPlace: boolean | null;
  /** Monde d'exemple du compte de revue d'Apple ; null pour un vrai plan. */
  reviewWorld: string | null;
  createdAt: string;
  /** Masqué après deux signalements distincts, en attendant la relecture (ADR §5) ; null ou absent : visible. */
  hiddenAt?: string | null;
  /** Titre annoncé à l'équipe (alerte de la file) ; null ou absent : pas encore. */
  titleAlertedAt?: string | null;
}
export type PlanPatch = Partial<
  Pick<
    PlanRecord,
    | 'status'
    | 'endReason'
    | 'titleReview'
    | 'titleRisk'
    | 'titleReviewedAt'
    | 'titleReviewedBy'
    | 'confirmedAt'
    | 'endedAt'
    | 'afterNotifiedAt'
    | 'chatErasedAt'
    | 'tookPlace'
    | 'hiddenAt'
  >
>;

export interface PlansRepository {
  create(plan: PlanRecord): Promise<void>;
  /**
   * Pose le plan et la place de qui pose (`plan_create_checked`, verrou consultatif de la personne) seulement si, depuis
   * la lecture de l'API, ni ses plans posés depuis `since` (`expectPosed`) ni ses places actives (`expectActive`) n'ont
   * bougé ; sinon `retry` (relire, réappliquer les règles du domaine, recommencer).
   */
  createChecked(plan: PlanRecord, since: string, expectPosed: number, expectActive: number): Promise<'created' | 'retry'>;
  find(id: string): Promise<PlanRecord | null>;
  findMany(ids: readonly string[]): Promise<PlanRecord[]>;
  /** Plans `open` ou `confirmed` des cellules données, du jour `fromDay` au jour `toDay` compris, par heure. */
  listLive(cells: readonly string[], fromDay: Day, toDay: Day, limit: number): Promise<PlanRecord[]>;
  /** « C’était comment ? » : pose `after_notified_at` seulement s'il est encore nul ; vrai si cet appel l'a posé. */
  markAfterNotified(id: string, at: string): Promise<boolean>;
  /** Conservation (ADR §11) : supprime les plans dont le jour est avant `day` (places, chat, bonjours, tournée en cascade). Rend leur nombre. */
  purgeBefore(day: Day, limit: number): Promise<number>;
  /** Conservation (ADR §11, « jamais au-delà du dernier compte de la tablée ») : supprime, par lots, les plans sans qui pose ni aucune place. */
  purgeOrphans(limit: number): Promise<number>;
  /** Plans de toutes les villes dont le jour est entre `fromDay` et `toDay` (compris), hors monde de revue (chiffres agrégés). */
  listByDays(fromDay: Day, toDay: Day, limit: number): Promise<PlanRecord[]>;
  /** Plans d'une zone dont le jour est entre `fromDay` et `toDay` (compris), hors retirés et hors monde de revue (« Le mois du quartier »). */
  listByZoneDays(zoneId: string, fromDay: Day, toDay: Day, limit: number): Promise<PlanRecord[]>;
  /** Plans posés par une personne depuis `since` (ISO, création), du plus récent au plus ancien (quotas). */
  listByHost(hostId: string, since: string): Promise<PlanRecord[]>;
  /**
   * Écrit le patch ; avec `expectStatus`, seulement si le statut n'a pas changé entre-temps (deux minuteurs, ou le
   * minuteur et un geste : un seul gagne). Rend vrai si la ligne a été écrite.
   */
  update(id: string, patch: PlanPatch, expectStatus?: PlanStatus, expectSeatsVersion?: number): Promise<boolean>;
  /** Plans `open` qui commencent au plus tard à `startsBefore` (minuteur : retrait 60 min avant). */
  listOpenStartingBefore(startsBefore: string, limit: number): Promise<PlanRecord[]>;
  /** Plans `confirmed` qui ont commencé au plus tard à `startedBefore` (minuteur : fin 3 h après). */
  listConfirmedStartedBefore(startedBefore: string, limit: number): Promise<PlanRecord[]>;
  /** Plans finis (`ended`) dont « C’était comment ? » n'est pas parti, commencés avant `startedBefore`. */
  listAfterPending(startedBefore: string, limit: number): Promise<PlanRecord[]>;
  /** Plans dont le chat n'est pas encore effacé, commencés avant `startedBefore`. */
  listChatNotErased(startedBefore: string, limit: number): Promise<PlanRecord[]>;
  /** Plans vivants dont qui pose a disparu (`hostId` null). */
  listLiveWithoutHost(limit: number): Promise<PlanRecord[]>;
  /** File « Titres à relire » : titres `pending` des plans vivants, les masqués d'abord, puis les plus risqués, puis les plus anciens. */
  titleQueue(limit: number): Promise<PlanRecord[]>;
  /**
   * Alerte de l'équipe : marque `titleAlertedAt` des titres `pending` de plans vivants pas encore annoncés (créés avant
   * `createdBefore` si donné) et rend ceux réellement marqués par cet appel.
   */
  claimTitleAlerts(createdBefore: string | null, at: string): Promise<PlanRecord[]>;
  /** Pose le code de partage ; faux s'il est déjà pris par un autre plan. */
  setShareCode(id: string, code: string): Promise<boolean>;
  findByShareCode(code: string): Promise<PlanRecord | null>;
}

// ── Places à la tablée ─────────────────────────────────────────────────────
export interface PlanSeatRecord extends Seat {
  /**
   * Clé primaire opaque de la ligne (`plan_seats.id`). Le temps réel diffuse la clé primaire d'une ligne supprimée sans
   * RLS : elle ne doit rien dire de qui est assis où. Jamais envoyée à l'app ; l'unicité est (planId, userId).
   */
  id: string;
  leftAt: string | null;
  feeling: PlanFeeling | null;
  feelingAt: string | null;
  lastReadAt: string | null;
}
export type PlanSeatPatch = Partial<Pick<PlanSeatRecord, 'status' | 'leftAt' | 'feeling' | 'feelingAt' | 'lastReadAt'>>;

/** Réponse de `plan_seat_take` : place prise (ou reprise), déjà assis, pleine, plan fermé (ou place retirée), absent. */
export const SEAT_TAKE_RESULTS = ['taken', 'already', 'full', 'closed', 'missing'] as const;
export type SeatTakeResult = (typeof SEAT_TAKE_RESULTS)[number];

export interface PlanSeatsRepository {
  /**
   * Prendre une place (fonction SQL `plan_seat_take`, verrou de la ligne du plan) : garantit seulement la capacité et
   * l'unicité, et monte `seats_version`. Une place `left` se reprend (en attente) ; une place `removed`, jamais.
   * La place `host` est réservée à qui pose (`plans.host_id`) : sinon erreur (bogue de l'appelant).
   */
  take(planId: string, userId: string, role: SeatRole, at: string): Promise<SeatTakeResult>;
  /** Comme `take`, sous verrou de la personne, si ses places actives sont encore `expectActive` ; sinon `retry`. */
  takeChecked(planId: string, userId: string, role: SeatRole, at: string, expectActive: number): Promise<SeatTakeResult | 'retry'>;
  find(planId: string, userId: string): Promise<PlanSeatRecord | null>;
  /** Places d'un plan (toutes), par ordre d'arrivée. */
  listForPlan(planId: string): Promise<PlanSeatRecord[]>;
  listForPlans(planIds: readonly string[]): Promise<PlanSeatRecord[]>;
  /** Places d'une personne, filtrées par statut. */
  listForUser(userId: string, statuses: readonly SeatStatus[]): Promise<PlanSeatRecord[]>;
  /**
   * Change une place (départ, retrait, ressenti, lu). Un départ ou un retrait monte `seats_version`. `confirmedAt` ne
   * s'écrit jamais ici : seulement par `confirm`. Rend vrai si la ligne a été écrite (un départ ou un retrait : vrai
   * seulement si la place était encore active, réponse de `plan_seat_set`).
   */
  update(planId: string, userId: string, patch: PlanSeatPatch): Promise<boolean>;
  /**
   * Écrit les confirmations décidées par le domaine (`confirmTable`) si la tablée n'a pas bougé depuis la lecture
   * (`seats_version` = `expectVersion`), et monte la version. Faux si elle a bougé : relire et recommencer.
   */
  confirm(planId: string, userIds: readonly string[], at: string, expectVersion: number): Promise<boolean>;
}

// ── Chat du plan ───────────────────────────────────────────────────────────
export interface PlanMessageRecord {
  id: string;
  planId: string;
  authorKind: PlanMessageAuthor;
  authorId: string | null;
  kind: PlanMessageKind;
  body: string | null;
  event: PlanChatEvent | null;
  /** Variables de l'événement (prénom, nom du minimoa) : la phrase s'écrit à la lecture, dans la langue de chacun. */
  eventVars: { name?: string; minimoa?: string };
  createdAt: string;
}

export interface PlanMessagesRepository {
  add(messages: readonly PlanMessageRecord[]): Promise<void>;
  find(id: string): Promise<PlanMessageRecord | null>;
  /** Du plus récent au plus ancien, strictement avant `before`. */
  page(planId: string, before: string | null, limit: number): Promise<PlanMessageRecord[]>;
  latest(planIds: readonly string[]): Promise<Map<string, PlanMessageRecord>>;
  /** Messages écrits par d'autres que `userId` depuis `since` (non lus), hors auteurs `hidden` (Audience). */
  countUnread(planId: string, userId: string, since: string | null, hidden?: readonly string[]): Promise<number>;
  /** Le message et au plus `around` messages avant et après (modération). */
  context(planId: string, messageId: string, around: number): Promise<PlanMessageRecord[]>;
  /** Effacement du lendemain midi : lignes supprimées (pas masquées). Rend le nombre de messages supprimés. */
  erase(planId: string): Promise<number>;
}

// ── Bonjours du lendemain ──────────────────────────────────────────────────
export interface PlanHelloRecord {
  planId: string;
  fromUser: string;
  toUser: string;
  createdAt: string;
}

export interface PlanHellosRepository {
  /** Idempotent ; rend vrai si le bonjour inverse existe déjà (bonjour mutuel : le lien peut naître). */
  add(hello: PlanHelloRecord): Promise<{ mutual: boolean }>;
  /** Bonjours envoyés par une personne pour ce plan (jamais ceux qu'elle a reçus). */
  listFrom(planId: string, fromUser: string): Promise<PlanHelloRecord[]>;
  /** Ménage : bonjours sans réponse écrits avant `before`. Rend le nombre supprimé. */
  purgeUnanswered(before: string): Promise<number>;
}

// ── Tournée ────────────────────────────────────────────────────────────────
export interface PlanShowingRecord {
  planId: string;
  userId: string;
  featured: boolean;
  shownAt: string;
  pushedAt: string | null;
}

export interface PlanShowingsRepository {
  /** Une ligne par plan et personne : la première fois compte (`shownAt` garde la première date). */
  record(showing: PlanShowingRecord): Promise<void>;
  /** Personnes à qui le plan a été montré (nombre réel de la tournée). */
  countForPlan(planId: string): Promise<number>;
  listForUser(userId: string, since: string): Promise<PlanShowingRecord[]>;
  /** Ménage à 30 jours. Rend le nombre supprimé. */
  purgeBefore(before: string): Promise<number>;
}

// ── Les cinq questions ─────────────────────────────────────────────────────
export interface TasteAnswerRecord {
  userId: string;
  questionId: string;
  choice: string;
  source: TasteSource;
  answeredOn: Day;
}

export interface TasteAnswersRepository {
  /** Crée ou remplace (une réponse par personne et question). */
  put(answers: readonly TasteAnswerRecord[]): Promise<void>;
  listForUser(userId: string): Promise<TasteAnswerRecord[]>;
  listForUsers(userIds: readonly string[]): Promise<TasteAnswerRecord[]>;
}

// ── Relecture des titres (ADR §5, 3) ───────────────────────────────────────
/** Relecture d'un titre après coup (IA, petit modèle) ; null : pas de verdict (IA coupée, budget, panne). */
export interface PlanTitleReviewer {
  review(input: { userId: string; title: string; locale: string }): Promise<PlanTitleVerdict | null>;
}
