/**
 * Administration (chantier « facturation-admin ») : routes `/admin/*`, réservées aux adresses de `ADMIN_EMAILS`.
 * Lecture seule sauf la modération. Les chiffres lourds viennent d'une petite table de statistiques
 * quotidiennes ; chaque chiffre porte sa période et la période précédente pour comparer.
 * Jamais de contenu de conversation hors du message signalé et de son contexte immédiat ; jamais
 * « qui quelqu'un veut rencontrer ».
 */
import { REPORT_PRIORITIES, SHAPES } from '@blowy/domain';
import { z } from 'zod';

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Id = z.string().uuid();

export const AdminMeZ = z.object({ email: z.string(), admin: z.literal(true) });
export type AdminMe = z.infer<typeof AdminMeZ>;

/** Un chiffre, sur sa période, et le même chiffre sur la période précédente (null : pas encore de recul). */
export const MetricZ = z.object({ value: z.number().nullable(), previous: z.number().nullable() });
export type Metric = z.infer<typeof MetricZ>;
/** Un taux entre 0 et 1, avec l'effectif sur lequel il porte. */
export const RateZ = z.object({ value: z.number().nullable(), previous: z.number().nullable(), base: z.number().int().nonnegative() });
export type Rate = z.infer<typeof RateZ>;
const ByWindow = z.object({ day: MetricZ, week: MetricZ, month: MetricZ });

export const AdminSeriesPointZ = z.object({ day: Day, value: z.number().nullable() });
export const AdminSeriesZ = z.object({ key: z.string(), label: z.string(), points: z.array(AdminSeriesPointZ) });
export type AdminSeries = z.infer<typeof AdminSeriesZ>;

/** Fraîcheur des chiffres : dernier jour complet calculé. Null : la tâche quotidienne n'a encore rien calculé. */
const Freshness = { asOf: Day.nullable(), computedAt: z.string().nullable() };

export const AdminOverviewZ = z.object({
  ...Freshness,
  accounts: z.object({ total: MetricZ, new: ByWindow, active: ByWindow }),
  retention: z.object({ d1: RateZ, d7: RateZ, d30: RateZ }),
  plus: z.object({ subscribers: MetricZ, trials: MetricZ, newTrials: ByWindow }),
  /** Série moyenne des comptes actifs (null : le chantier « rituels » ne la fournit pas encore). */
  averageStreak: MetricZ,
  series: z.array(AdminSeriesZ),
});
export type AdminOverview = z.infer<typeof AdminOverviewZ>;

const AdminShapeZ = z.enum(SHAPES);
export const AdminTopMinimoaZ = z.object({
  petName: z.string(),
  species: z.string(),
  ownerName: z.string(),
  shape: AdminShapeZ.nullable(),
  streak: z.number().int().nullable(),
  activeLinks: z.number().int(),
});
export type AdminTopMinimoa = z.infer<typeof AdminTopMinimoaZ>;

export const VISION_AXES_ADMIN = ['foyer', 'ancrage', 'elan', 'rythme', 'cap'] as const;
/** Répartition d'un axe de vision en 5 tranches, de −100 à +100 (comptes). */
export const AdminVisionAxisZ = z.object({ axis: z.enum(VISION_AXES_ADMIN), buckets: z.array(z.number().int().nonnegative()).length(5) });

export const AdminMinimoasZ = z.object({
  ...Freshness,
  messages: z.object({ day: MetricZ, week: MetricZ, month: MetricZ }),
  /** Part des messages de minimoas suivis d'une réponse humaine dans le lien sous 24 h (semaine). */
  reactionRate: RateZ,
  shapes: z.object({ en_forme: z.number().int(), bof: z.number().int(), boude: z.number().int() }).nullable(),
  visions: z.array(AdminVisionAxisZ).nullable(),
  top: z.array(AdminTopMinimoaZ),
  series: z.array(AdminSeriesZ),
});
export type AdminMinimoas = z.infer<typeof AdminMinimoasZ>;

export const AdminFunnelZ = z.object({
  ...Freshness,
  /** Semaine glissante (et la précédente). `proposed` : null tant que « vision » ne compte pas les propositions. */
  encounters: z.object({ proposed: MetricZ, waved: MetricZ, accepted: MetricZ }),
  /** Compatibilité moyenne des rencontres proposées, de 0 à 100 (null : pas encore fournie par « vision »). */
  averageCompatibility: MetricZ,
  /** Liens actifs où les deux ont écrit le dernier jour calculé (la série des liens vit avec la conversation), contre 7 jours plus tôt. */
  wroteTogether: MetricZ,
  links: z.object({ active: z.number().int(), ghost: z.number().int(), archived: z.number().int() }),
  series: z.array(AdminSeriesZ),
});
export type AdminFunnel = z.infer<typeof AdminFunnelZ>;

// ── Modération ─────────────────────────────────────────────────────────────

export const REPORT_STATUSES = ['open', 'handled'] as const;
export const ModerationActionKindZ = z.enum(['warn', 'suspend', 'delete', 'dismiss', 'lift']);
export type ModerationActionKind = z.infer<typeof ModerationActionKindZ>;
/**
 * Toutes les actions du journal, y compris celles de la file « Titres à relire » (plans) : `plan_title_ok`
 * (« C’est bon »), `plan_title_remove` (« Retirer »), et celles de la vue « Lieux » : `place_list` (valider),
 * `place_retire` (refuser), `place_edit` (corriger), et de la vue « Villes » : `city_open`, `city_close`. Les anciens
 * lecteurs gardent `action` (repli : `dismiss`, `delete`).
 */
export const AuditActionKindZ = z.enum(['warn', 'suspend', 'delete', 'dismiss', 'lift', 'plan_title_ok', 'plan_title_remove', 'place_list', 'place_retire', 'place_edit', 'city_open', 'city_close']);
export type AuditActionKind = z.infer<typeof AuditActionKindZ>;
/** Repli d'une action du journal vers les valeurs que connaissent les anciens lecteurs. */
export const legacyAuditAction = (k: AuditActionKind): ModerationActionKind =>
  k === 'plan_title_remove' || k === 'place_retire' ? 'delete' : k === 'plan_title_ok' || k === 'place_list' || k === 'place_edit' || k === 'city_open' || k === 'city_close' ? 'dismiss' : k;

export const AdminPersonZ = z.object({ id: Id, displayName: z.string() });
export const AdminReportItemZ = z.object({
  id: z.string(),
  createdAt: z.string(),
  /** Motif du signalement (`REPORT_REASONS` du contrat). */
  reason: z.string(),
  details: z.string().nullable(),
  status: z.enum(REPORT_STATUSES),
  /** Heures écoulées depuis le signalement (jusqu'à son traitement s'il est traité). */
  ageHours: z.number(),
  /** Ouvert depuis plus de 24 h (délai cible). */
  overdue: z.boolean(),
  reporter: AdminPersonZ.nullable(),
  target: AdminPersonZ.extend({ suspended: z.boolean(), /** Fin de la suspension (null : sans fin, ou pas suspendu). */ suspendedUntil: z.string().nullable(), openReports: z.number().int(), totalReports: z.number().int() }).nullable(),
  linkId: z.string().nullable(),
  /** Signalement dans un groupe (message, membre ou le groupe) : `GET /admin/groups/:id`, fermeture possible. */
  groupId: z.string().nullable().optional(),
  hasMessage: z.boolean(),
  /** `kind` : l'action exacte (dont celles de la file « Titres à relire ») ; `action` : repli pour les anciens lecteurs. */
  resolution: z.object({ action: ModerationActionKindZ, kind: AuditActionKindZ.optional(), at: z.string(), by: z.string() }).nullable(),
  /** File de modération : urgent (mineur, menace), haut (haine, arnaque, plusieurs personnes), normal. */
  priority: z.enum(REPORT_PRIORITIES),
  /** Qui a signalé : une personne, ou le filtre automatique (message bloqué ou signalé, photo retirée). */
  source: z.enum(['person', 'filter']),
  /** Catégorie trouvée par le filtre (`MODERATION_CATEGORIES` du domaine), null pour un signalement d'une personne sans note. */
  category: z.string().nullable(),
  /** Signalement fait dans le monde d'exemple du compte de revue d'Apple (personnes fictives) : rien à traiter. */
  review: z.boolean(),
});
export type AdminReportItem = z.infer<typeof AdminReportItemZ>;

export const AdminReportsZ = z.object({
  items: z.array(AdminReportItemZ),
  nextCursor: z.string().nullable(),
  /** Compteurs pour l'en-tête : ouverts, dont en retard sur les 24 h. */
  open: z.number().int(),
  overdue: z.number().int(),
  /** Délai cible de traitement, en heures. */
  targetHours: z.number().int(),
});
export type AdminReports = z.infer<typeof AdminReportsZ>;

export const AdminReportsQuery = z.object({
  status: z.enum(['open', 'handled', 'all']).default('open'),
  reason: z.string().max(40).optional(),
  q: z.string().trim().max(60).optional(),
  cursor: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type AdminReportsQuery = z.infer<typeof AdminReportsQuery>;

export const AdminContextMessageZ = z.object({
  id: z.string(),
  at: z.string(),
  /** Qui parle, du point de vue du signalement. */
  author: z.enum(['reporter', 'target', 'minimoa', 'system']),
  kind: z.string(),
  body: z.string().nullable(),
  /** URL signée courte, pour le message signalé seulement s'il s'agit d'une photo. */
  photoUrl: z.string().nullable(),
  reported: z.boolean(),
});
export type AdminContextMessage = z.infer<typeof AdminContextMessageZ>;

export const AdminAuditEntryZ = z.object({
  id: z.string(),
  at: z.string(),
  adminEmail: z.string(),
  action: ModerationActionKindZ,
  /** L'action exacte (présente depuis les actions des plans) ; absente : `action`. */
  kind: AuditActionKindZ.optional(),
  targetUserId: z.string().nullable(),
  /** Prénom au moment de l'action (le compte peut avoir été supprimé depuis). */
  targetName: z.string().nullable(),
  reportId: z.string().nullable(),
  reason: z.string(),
  /** Fin de suspension (suspendre) ; null sinon ou sans fin. */
  until: z.string().nullable(),
});
export type AdminAuditEntry = z.infer<typeof AdminAuditEntryZ>;

export const AdminReportDetailZ = z.object({
  report: AdminReportItemZ,
  /** Le message signalé et au plus deux messages avant et après, dans le même lien. Vide sans message signalé. */
  context: z.array(AdminContextMessageZ),
  /** Actions déjà prises sur la personne signalée. */
  history: z.array(AdminAuditEntryZ),
});
export type AdminReportDetail = z.infer<typeof AdminReportDetailZ>;

export const ModerationActionBody = z
  .object({
    action: ModerationActionKindZ,
    targetUserId: Id,
    reportId: z.string().max(40).optional(),
    /** Motif écrit dans le journal (et, pour avertir, envoyé à la personne). */
    reason: z.string().trim().min(3).max(500),
    /** Suspendre : nombre de jours (absent : jusqu'à levée). */
    days: z.number().int().min(1).max(365).optional(),
    /** Supprimer : recopier le prénom du compte, pour éviter une erreur. */
    confirmName: z.string().trim().max(40).optional(),
    /**
     * Supprimer : exclusion définitive (vrai par défaut) — l'empreinte de l'identifiant Apple ou Google est gardée
     * 3 ans et toute nouvelle inscription avec lui est refusée. Faux : simple suppression (le compte peut revenir).
     */
    ban: z.boolean().optional(),
  })
  .refine((b) => b.action !== 'dismiss' || b.reportId !== undefined, { message: 'reportId requis pour classer', path: ['reportId'] });
export type ModerationActionBody = z.infer<typeof ModerationActionBody>;

export const ModerationResultZ = z.object({ ok: z.literal(true), entry: AdminAuditEntryZ });

export const AdminAuditZ = z.object({ items: z.array(AdminAuditEntryZ), nextCursor: z.string().nullable() });
export type AdminAudit = z.infer<typeof AdminAuditZ>;
export const AdminAuditQuery = z.object({
  action: AuditActionKindZ.optional(),
  q: z.string().trim().max(60).optional(),
  cursor: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type AdminAuditQuery = z.infer<typeof AdminAuditQuery>;

export const AdminSuspensionZ = z.object({ userId: Id, displayName: z.string(), since: z.string(), until: z.string().nullable(), reason: z.string() });
export const AdminSuspensionsZ = z.object({ items: z.array(AdminSuspensionZ), nextCursor: z.string().nullable() });
export type AdminSuspensions = z.infer<typeof AdminSuspensionsZ>;
export const AdminPageQuery = z.object({ cursor: z.string().max(80).optional(), limit: z.coerce.number().int().min(1).max(100).default(25) });

// ── Coûts IA ───────────────────────────────────────────────────────────────

export const AdminAiCostsZ = z.object({
  /** Faux tant que le service d'usage du chantier « plateforme » n'est pas branché (journal vide). */
  available: z.boolean(),
  /** Interrupteur général de l'IA (`AI_KILL_SWITCH`) : `on` = IA coupée. */
  killSwitch: z.enum(['on', 'off']).nullable(),
  /** Plafond global de dépense par jour, en dollars (prix des fournisseurs). */
  dailyCeilingUsd: z.number().nullable(),
  todaySpendUsd: z.number().nullable(),
  days: z.array(z.object({ day: Day, feature: z.string(), calls: z.number().int(), costUsd: z.number() })),
  byFeature: z.array(z.object({ feature: z.string(), calls: z.number().int(), costUsd: z.number() })),
});
export type AdminAiCosts = z.infer<typeof AdminAiCostsZ>;
export const AdminAiCostsQuery = z.object({ days: z.coerce.number().int().min(1).max(90).default(30) });

export const adminRoutes = {
  me: () => '/admin/me',
  overview: () => '/admin/overview',
  minimoas: () => '/admin/minimoas',
  funnel: () => '/admin/funnel',
  reports: () => '/admin/reports',
  report: (id: string) => `/admin/reports/${encodeURIComponent(id)}`,
  actions: () => '/admin/moderation/actions',
  audit: () => '/admin/audit',
  suspensions: () => '/admin/suspensions',
  aiCosts: () => '/admin/ai-costs',
  /** Ton chemin : GET tout (unités, questions, compteur du jour). */
  chemin: () => '/admin/chemin',
  /** POST : créer une question (brouillon). */
  cheminQuestions: () => '/admin/chemin/questions',
  /** PUT : modifier une question (elle repasse en brouillon si elle était relue). */
  cheminQuestion: (id: string) => `/admin/chemin/questions/${encodeURIComponent(id)}`,
  /** POST : changer le statut d'une question. */
  cheminQuestionStatus: (id: string) => `/admin/chemin/questions/${encodeURIComponent(id)}/status`,
  /** POST : créer une unité (et ses étapes). */
  cheminUnits: () => '/admin/chemin/units',
  /** PUT : modifier une unité et ses étapes. */
  cheminUnit: (id: string) => `/admin/chemin/units/${encodeURIComponent(id)}`,
  /** POST : changer le statut d'une unité (et de ses étapes). */
  cheminUnitStatus: (id: string) => `/admin/chemin/units/${encodeURIComponent(id)}/status`,
  /** GET : séances faites aujourd'hui. */
  cheminStats: () => '/admin/chemin/stats',
} as const;

export * from './chemin-admin';
