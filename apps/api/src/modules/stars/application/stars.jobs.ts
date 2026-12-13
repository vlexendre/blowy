import { Inject, Injectable, Logger } from '@nestjs/common';
import { CARE_ACTIONS, CARE_EFFECTS, VISION_TEST_IDS, dayOf, historyGrants } from '@blowy/domain';
import { PETS } from '../../../shared/tokens';
import { LIFECYCLE_LOG, type LifecycleLog } from '../../fidelite/ports';
import type { PetsRepository } from '../../pets/ports';
import type { SeanceAnswersRepository } from '../../seance/ports';
import { SEANCE_ANSWERS } from '../../seance/tokens';
import type { VisionStore } from '../../vision/ports';
import { VISION_STORE } from '../../vision/tokens';
import { STAR_GRANTS, type StarGrantsRepository } from '../ports';
import { Stars } from './stars.service';

/** Marque d'un compte repris (journal `lifecycle_messages`) : il n'est plus retraité. */
export const STARS_REPRISE_KEY = 'stars:reprise';
const BATCH = 50;
/** Toutes les observations d'une personne lues pour retrouver le test actuel. */
const SIGNALS = 2000;
const SINCE_EVER = '2000-01-01';

/**
 * Reprise de l'historique des étoiles, par petits lots, idempotente : pour chaque compte pas encore repris, les gains
 * qu'on peut recalculer de ce qui est gardé (`historyGrants` : soins distincts par geste et par jour, réponses du jour
 * non passées encore gardées, réponses du test actuel), écrits avec les mêmes clés que les gains du moment (aucun double
 * comptage), puis la marque du compte. Les comptes défilent par identifiant ; un tour fini, le travail se repose
 * jusqu'au prochain démarrage (les comptes créés depuis n'ont que des gains du moment).
 */
@Injectable()
export class StarsJobs {
  private readonly logger = new Logger('Étoiles');
  private cursor: string | null = null;
  private finished = false;

  constructor(
    @Inject(STAR_GRANTS) private readonly grants: StarGrantsRepository,
    @Inject(Stars) private readonly stars: Stars,
    @Inject(LIFECYCLE_LOG) private readonly log: LifecycleLog,
    @Inject(PETS) private readonly pets: PetsRepository,
    @Inject(SEANCE_ANSWERS) private readonly answers: SeanceAnswersRepository,
    @Inject(VISION_STORE) private readonly vision: VisionStore,
  ) {}

  async runDue(now: Date, deadline?: number): Promise<number> {
    if (this.finished) return 0;
    let done = 0;
    while (deadline === undefined || Date.now() < deadline) {
      const ids = await this.grants.profilesAfter(this.cursor, BATCH);
      if (ids.length === 0) {
        this.finished = true;
        break;
      }
      const marks = await this.log.keys(ids);
      for (const id of ids) {
        if (!marks.get(id)?.has(STARS_REPRISE_KEY)) {
          await this.reprise(id, now);
          done += 1;
        }
        this.cursor = id;
      }
      if (deadline === undefined) continue;
    }
    if (done > 0) this.logger.log(`${done} compte(s) repris`);
    return done;
  }

  /** Reprend un compte : ses gains calculables, puis sa marque (rejouer la reprise n'ajoute rien). */
  async reprise(userId: string, now: Date): Promise<number> {
    const pet = await this.pets.findByOwner(userId);
    const care = pet
      ? (
          await Promise.all(
            CARE_ACTIONS.map(async (action) =>
              (await this.pets.listEventsSince(pet.id, CARE_EFFECTS[action].event, new Date(0).toISOString())).map((e) => ({ action, day: dayOf(new Date(e.createdAt)) })),
            ),
          )
        ).flat()
      : [];
    const seance = (await this.answers.listForUsers([userId], SINCE_EVER, dayOf(now))).map((a) => ({ day: a.day, questionId: a.questionId, skipped: a.skipped }));
    const testAt = (await this.vision.listSignals(userId, SIGNALS)).find((s) => s.source === 'test')?.at ?? null;
    const added = await this.stars.history(userId, historyGrants({ care, seance, test: testAt ? { passage: testAt, questionIds: VISION_TEST_IDS } : null }));
    await this.log.claim(userId, STARS_REPRISE_KEY, now.toISOString());
    return added;
  }
}
