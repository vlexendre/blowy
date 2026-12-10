export interface BlockRecord {
  blocker: string;
  blocked: string;
  createdAt: string;
  /** Fait depuis une tablée par la clé d'une place : identité jamais révélée (montré sans prénom ni visage). */
  viaPlan?: boolean;
  /** Le plan d'où vient ce blocage (null s'il a été supprimé). */
  viaPlanId?: string | null;
  /** Référence opaque pour lever un blocage fait depuis une tablée (jamais l'identifiant de la personne). */
  ref?: string | null;
}

export interface BlocksRepository {
  add(block: BlockRecord): Promise<void>;
  remove(blocker: string, blocked: string): Promise<void>;
  listBy(blocker: string): Promise<BlockRecord[]>;
  /** Personnes bloquées par `userId` ou qui l'ont bloqué. */
  blockedEitherWay(userId: string): Promise<Set<string>>;
}

export interface ReportRecord {
  /** Null une fois le compte supprimé (`on delete set null`). */
  reporter: string | null;
  targetUser: string | null;
  linkId: string | null;
  /** Message signalé, dans `linkId` (null : signalement de la personne, sans message précis). */
  messageId?: string | null;
  /** Signalement dans un groupe (spéc §26) : le groupe, et le message signalé s'il y en a un. */
  groupId?: string | null;
  groupMessageId?: string | null;
  /** Plans (ADR 0001 §5) : le plan signalé, et le message de son chat s'il y en a un (extrait gardé après l'effacement). */
  planId?: string | null;
  planMessageId?: string | null;
  reason: string;
  details: string | null;
  createdAt: string;
  /** Qui signale : une personne (défaut) ou le filtre automatique (`reporter` est alors null). */
  source?: 'person' | 'filter';
  /** 0 normal · 1 haut · 2 urgent (`reportPriority` du domaine). */
  priority?: number;
  /** Catégorie trouvée par le filtre (message, note, photo), ou null. */
  category?: string | null;
  /** Fait dans le monde d'exemple du compte de revue : ni alerte, ni escalade, ni statistique. */
  review?: boolean;
  /** Équipe prévenue (récapitulatif envoyé) ; null : pas encore. */
  alertedAt?: string | null;
  /** Remonté après 24 h sans traitement ; null : pas encore. */
  escalatedAt?: string | null;
}

/** Un signalement tel que l'équipe le voit dans une alerte (jamais de contenu ni de prénom). */
export interface ReportAlertRow {
  id: string;
  reason: string;
  source: 'person' | 'filter';
  category: string | null;
  priority: number;
  createdAt: string;
}

export interface ReportsRepository {
  add(report: ReportRecord): Promise<void>;
  /** Personnes signalées par `reporter`. */
  reportedBy(reporter: string): Promise<Set<string>>;
  /** Instants (ISO) des signalements faits par `reporter` depuis `since` : plafond quotidien des signalements. */
  createdBySince(reporter: string, since: string): Promise<string[]>;
  /** Un signalement ouvert du filtre automatique existe-t-il déjà sur ce compte avec cette catégorie ? */
  hasOpenFiltered(targetUser: string, category: string): Promise<boolean>;
  /** Signalements ouverts d'autres personnes sur ce compte : combien de personnes différentes, dont « mineur ». */
  openReportersOf(targetUser: string): Promise<{ distinct: number; minor: number }>;
  /** Personnes distinctes ayant signalé ce plan (signalements ouverts, motifs donnés), depuis `since` si donné. */
  openPlanReporters(planId: string, reasons: readonly string[], since: string | null): Promise<number>;
  /** Signalements ouverts de ces motifs, par plan (file de relecture : titre, lieu). */
  openCountsForPlans(planIds: readonly string[], reasons: readonly string[]): Promise<Map<string, number>>;
  /** Monte la priorité des signalements ouverts sur ce compte (jamais ne la baisse). */
  raisePriority(targetUser: string, priority: number): Promise<void>;
  /** Réserve (une seule fois) les signalements pas encore annoncés à l'équipe, hors monde de revue, `limit` au plus. */
  claimUnalerted(at: string, limit: number): Promise<ReportAlertRow[]>;
  /** Signalements pas encore annoncés (hors revue) : y en a-t-il, et un urgent parmi eux ? */
  pendingAlerts(): Promise<{ count: number; urgent: boolean }>;
  /** Dernier récapitulatif envoyé (hors revue), ou null. */
  lastAlertAt(): Promise<string | null>;
  /** Réserve les signalements ouverts créés avant `before`, pas encore remontés (hors revue), et les passe au moins en priorité haute. */
  claimOverdue(before: string, at: string, limit: number): Promise<ReportAlertRow[]>;
  /** Supprime les signalements faits par ce compte (remise à neuf du monde de revue). */
  removeBy(reporter: string): Promise<void>;
}
