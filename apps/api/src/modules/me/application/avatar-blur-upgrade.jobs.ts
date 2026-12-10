/**
 * Travail planifié (`modules/tick/jobs.ts`), idempotent et borné : refait les vignettes floues déjà stockées d'une
 * recette plus ancienne (flou trop faible : on lisait l'ovale du visage et les cheveux). Une vignette de la recette
 * actuelle porte `BLUR_RECIPE_TAG` et n'est pas touchée ; une vignette absente est laissée à `AvatarBlurJobs`.
 * Parcours des profils avec photo par pages, dans l'ordre des identifiants ; au plus `MADE_PER_TICK` vignettes refaites
 * par passage. Une passe finie, il se repose 24 h (une photo changée entre-temps a déjà sa vignette neuve).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { hasBlurRecipe } from '../../../integrations/images/ports';
import type { Storage } from '../../../integrations/storage/ports';
import { PROFILES, STORAGE } from '../../../shared/tokens';
import type { ProfilesRepository } from '../ports';
import { AvatarBlurs, blurPathOf } from './avatar-blurs';

const CHECKED_PER_TICK = 100;
const MADE_PER_TICK = 20;
const REST_MS = 24 * 3_600_000;

@Injectable()
export class AvatarBlurUpgradeJobs {
  private readonly logger = new Logger('AvatarBlurUpgradeJobs');
  private cursor: string | null = null;
  private restUntil = 0;
  private readonly failed = new Set<string>();

  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(STORAGE) private readonly storage: Storage,
    @Inject(AvatarBlurs) private readonly blurs: AvatarBlurs,
  ) {}

  async runDue(now: Date, deadline?: number): Promise<number> {
    if (now.getTime() < this.restUntil) return 0;
    const page = await this.profiles.listAvatarsAfter(this.cursor, CHECKED_PER_TICK);
    let made = 0;
    let seen = 0;
    for (const p of page) {
      if (made >= MADE_PER_TICK || (deadline !== undefined && Date.now() >= deadline)) break;
      if (p.avatarPath && !this.failed.has(p.avatarPath)) {
        try {
          const stored = await this.storage.read(blurPathOf(p.avatarPath));
          if (stored && !hasBlurRecipe(stored.bytes)) {
            if (await this.blurs.make(p.avatarPath)) made += 1;
            else this.failed.add(p.avatarPath);
          }
        } catch (err) {
          this.logger.warn(`vignette floue non refaite : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
          this.failed.add(p.avatarPath);
        }
      }
      this.cursor = p.id;
      seen += 1;
    }
    if (seen === page.length && page.length < CHECKED_PER_TICK) {
      this.cursor = null;
      this.restUntil = now.getTime() + REST_MS;
      this.failed.clear();
    }
    return made;
  }
}
