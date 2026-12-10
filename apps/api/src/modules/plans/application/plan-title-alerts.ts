/**
 * Alerte de l'équipe sur la file « Titres à relire » (ADR 0001 §5, 4) : au-delà de 20 titres en attente, ou quand un
 * titre attend depuis plus de 2 h. Par le port `Mailer`, vers `ADMIN_EMAILS` (comme les alertes de signalements ;
 * aucune clé dans le code). Les titres annoncés sont réservés en base (`title_alerted_at`) avant l'envoi : deux
 * minuteurs n'envoient pas deux fois la même alerte ; une nouvelle alerte ne part que pour des titres nouveaux.
 * Aucun titre ni prénom dans l'e-mail.
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { planTitlesAlertEmail } from '@blowy/content';
import { PLAN_TITLE_ALERT_HOURS, planTitleAlertDue } from '@blowy/domain';
import type { Env } from '../../../config/env';
import type { Mailer } from '../../../integrations/mailer/mailer';
import { ENV, MAILER } from '../../../shared/tokens';
import { PlansCore } from './plans-core';

const QUEUE_SCAN = 200;

@Injectable()
export class PlanTitleAlerts {
  private readonly logger = new Logger('Titres à relire');

  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Envoie l'alerte si elle est due. Rend le nombre de titres annoncés. */
  async runDue(now: Date): Promise<number> {
    const team = this.env.facturationAdmin.adminEmails;
    if (team.length === 0) return 0;
    const pending = await this.core.plans.titleQueue(QUEUE_SCAN);
    const kind = planTitleAlertDue({ pending: pending.map((p) => ({ createdAt: p.createdAt, alerted: !!p.titleAlertedAt })), now });
    if (!kind) return 0;
    const before = kind === 'late' ? new Date(now.getTime() - PLAN_TITLE_ALERT_HOURS * 3_600_000).toISOString() : null;
    const claimed = await this.core.plans.claimTitleAlerts(before, now.toISOString());
    if (claimed.length === 0) return 0;
    const oldest = pending.reduce((m, p) => Math.min(m, Date.parse(p.createdAt)), now.getTime());
    const mail = planTitlesAlertEmail({ kind, pending: pending.length, hidden: pending.filter((p) => p.hiddenAt).length, oldestHours: (now.getTime() - oldest) / 3_600_000, adminUrl: this.env.audit.adminUrl });
    for (const to of team) {
      try {
        await this.mailer.send({ to, ...mail });
      } catch (err) {
        this.logger.warn(`alerte « Titres à relire » non envoyée : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
      }
    }
    return claimed.length;
  }
}
