/**
 * La relance de 17 h (`plan_featured`, ADR 0001 §10 et C5) : le minimoa met un plan de ce soir en avant, seulement si la
 * séance du jour n'est pas faite ; une par personne et par jour au plus ; builds « Plans » seulement (appareils notés à
 * l'enregistrement) ; réglable (« Les plans du quartier »). Les heures calmes, le plafond, la décroissance et le réglage
 * sont ceux du `Notifier` (priorité `ritual`, fenêtre 17 h – 20 h).
 *
 * Idempotent : chaque personne est examinée une fois par jour (clé `plan_featured:<jour>` réservée avant de décider),
 * par pages d'identifiants croissants, dans le temps donné au minuteur.
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { SEANCE_SIZE, localTimeOf } from '@blowy/domain';
import type { Env } from '../../../config/env';
import { NOTIFIER, type Notifier } from '../../../integrations/push/notifier';
import { ENV, PETS } from '../../../shared/tokens';
import { LIFECYCLE_LOG, type LifecycleLog } from '../../fidelite/ports';
import { type DevicesRepository, PUSH_DEVICES } from '../../notifications/ports';
import type { PetsRepository } from '../../pets/ports';
import type { SeanceAnswersRepository } from '../../seance/ports';
import { SEANCE_ANSWERS } from '../../seance/tokens';
import type { TickJob } from '../../tick/tick-job';
import { PlansUseCases } from './plans.usecases';

/** Les cinq villes sont à l'heure de Paris. */
const PLANS_TIME_ZONE = 'Europe/Paris';
const START_HOUR = 17;
const END_HOUR = 20;
const PAGE = 200;

export const planFeaturedKey = (day: string): string => `plan_featured:${day}`;

@Injectable()
export class PlanFeaturedJobs implements TickJob {
  private readonly logger = new Logger('PlanFeatured');

  constructor(
    @Inject(PlansUseCases) private readonly plans: PlansUseCases,
    @Inject(PUSH_DEVICES) private readonly devices: DevicesRepository,
    @Inject(LIFECYCLE_LOG) private readonly log: LifecycleLog,
    @Inject(SEANCE_ANSWERS) private readonly answers: SeanceAnswersRepository,
    @Inject(PETS) private readonly pets: PetsRepository,
    @Inject(NOTIFIER) private readonly notifier: Notifier,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async runDue(now: Date, deadline: number = Date.now() + 20_000): Promise<number> {
    const local = localTimeOf(now, PLANS_TIME_ZONE);
    if (local.hour < START_HOUR || local.hour >= END_HOUR) return 0;
    const day = local.day;
    const key = planFeaturedKey(day);
    const min = { ios: this.env.appVersions.ios.plansBuild, android: this.env.appVersions.android.plansBuild };
    let after: string | null = null;
    let sent = 0;
    while (Date.now() < deadline) {
      const page = await this.devices.pageUsersWithBuild(min, after, PAGE);
      if (page.length === 0) break;
      after = page[page.length - 1] ?? null;
      const claimed = await this.log.keys(page);
      for (const userId of page) {
        if (Date.now() >= deadline) break;
        if (claimed.get(userId)?.has(key)) continue;
        // Réservée avant de décider : une personne n'est examinée qu'une fois par jour, envoi ou non.
        if (!(await this.log.claim(userId, key, now.toISOString()))) continue;
        try {
          // Séance du jour faite : pas de relance (au plus un rappel « rituel » par jour).
          if (((await this.answers.countByDay(userId, day, day)).get(day) ?? 0) >= SEANCE_SIZE) continue;
          const featured = await this.plans.featuredTonight(userId);
          if (!featured) continue;
          const pet = await this.pets.findByOwner(userId);
          await this.notifier.notify(userId, 'plan_featured', { planId: featured.planId, ...(pet ? { minimoa: pet.name } : {}) });
          sent += 1;
        } catch (err) {
          this.logger.warn(`relance de 17 h non faite : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
        }
      }
      if (page.length < PAGE) break;
    }
    return sent;
  }
}
