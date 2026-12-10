/**
 * Visages de la démo locale (BLOWY_DEMO=1, adaptateurs mémoire seulement) : portraits fictifs générés par l'équipe
 * (`apps/api/fixtures/portraits`, aucune personne réelle), posés comme photos de profil contrôlées et prises sur le
 * moment, puis passés par la même chaîne que la production (vignette floue, vignettes de plan, ré-encodage).
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Storage } from '../integrations/storage/ports';
import type { Clock } from '../shared/clock';
import type { Ids } from '../shared/ids';
import { CLOCK, IDS, PROFILES, STORAGE } from '../shared/tokens';
import { AvatarBlurs } from '../modules/me/application/avatar-blurs';
import type { ProfilesRepository } from '../modules/me/ports';
import { DEMO_CHLOE, DEMO_INES, DEMO_JADE, DEMO_LEA, DEMO_MALO, DEMO_NOE, DEMO_SASHA, DEMO_YANIS } from './demo';

/** Portrait de chaque personne de démo (nom du fichier, sans extension). */
const PORTRAIT_OF: Readonly<Record<string, string>> = {
  [DEMO_LEA]: 'lea',
  [DEMO_MALO]: 'malo',
  [DEMO_SASHA]: 'sasha',
  [DEMO_INES]: 'ines',
  [DEMO_YANIS]: 'yanis',
  [DEMO_CHLOE]: 'camille',
  [DEMO_NOE]: 'hugo',
  [DEMO_JADE]: 'nora',
};

/** Dossier des portraits (lancé depuis `apps/api` ou depuis la racine du dépôt), ou null. */
export function portraitsDir(): string | null {
  for (const dir of [resolve(process.cwd(), 'fixtures/portraits'), resolve(process.cwd(), 'apps/api/fixtures/portraits')]) if (existsSync(dir)) return dir;
  return null;
}

@Injectable()
export class DemoPortraits {
  private readonly logger = new Logger('Démo · visages');

  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(STORAGE) private readonly storage: Storage,
    @Inject(AvatarBlurs) private readonly blurs: AvatarBlurs,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IDS) private readonly ids: Ids,
  ) {}

  /** Pose le portrait de chaque personne de démo qui n'a pas encore de photo. */
  async seed(): Promise<number> {
    const dir = portraitsDir();
    if (!dir) {
      this.logger.warn('portraits fictifs introuvables (apps/api/fixtures/portraits) : visages cachés');
      return 0;
    }
    let n = 0;
    for (const [userId, name] of Object.entries(PORTRAIT_OF)) {
      const profile = await this.profiles.findById(userId);
      const file = resolve(dir, `${name}.jpg`);
      if (!profile || profile.avatarPath || !existsSync(file)) continue;
      const path = `avatars/${userId}/${this.ids.uuid()}.jpg`;
      await this.storage.write(path, { bytes: readFileSync(file), contentType: 'image/jpeg' });
      const now = this.clock.now().toISOString();
      await this.profiles.update(userId, { avatarPath: path, avatarCheckedAt: now, selfieVerifiedAt: now, selfiePendingPath: null });
      await this.blurs.makeQuietly(path);
      n += 1;
    }
    return n;
  }
}
