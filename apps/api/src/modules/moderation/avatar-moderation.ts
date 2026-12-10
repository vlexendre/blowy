/**
 * Photo de profil passée au filtre (`PhotoCheck`) : à l'envoi (refus clair si elle est rejetée) et, pour celles qui
 * n'ont pas pu être vérifiées (IA indisponible) ou qui datent d'avant le filtre, par le minuteur.
 * Une photo rejetée est retirée et effacée du stockage, sa vignette floue avec ; l'équipe reçoit un signalement automatique (urgent si la
 * personne semble mineure) sans la photo elle-même.
 */
import { Inject, Injectable } from '@nestjs/common';
import type { AiModerationLabel } from '@blowy/domain';
import type { Storage } from '../../integrations/storage/ports';
import type { Clock } from '../../shared/clock';
import { CLOCK, PROFILES, STORAGE } from '../../shared/tokens';
import { AvatarBlurs } from '../me/application/avatar-blurs';
import type { Profile, ProfilesRepository } from '../me/ports';
import { PhotoCheck } from './photo-check';
import { ReportDesk } from './report-desk';

/** `unreadable` : l'IA n'a pas pu lire l'image ; la photo reste, mais elle n'est pas « contrôlée » (plans). */
/** `retry` : photo prise sur le moment (builds « Plans ») sans visage entier ou illisible : effacée, à refaire. */
export type AvatarOutcome = 'ok' | 'unreadable' | 'rejected' | 'unchecked' | 'retry';

@Injectable()
export class AvatarModeration {
  constructor(
    @Inject(PhotoCheck) private readonly check: PhotoCheck,
    @Inject(ReportDesk) private readonly desk: ReportDesk,
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(STORAGE) private readonly storage: Storage,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(AvatarBlurs) private readonly blurs: AvatarBlurs,
  ) {}

  /** Vérifie `path` pour `profile`. Une photo rejetée est effacée (et retirée du profil si c'était la sienne). */
  async review(profile: Profile, path: string, selfie = false): Promise<AvatarOutcome> {
    const verdict = await this.check.check(profile.id, path, profile.locale, selfie || profile.selfiePendingPath === path);
    const now = this.clock.now().toISOString();
    if (verdict.kind === 'unchecked') return 'unchecked';
    // Photo prise sur le moment inutilisable (pas un visage entier) : rien d'abusif, aucun signalement. Effacée dans tous
    // les cas, comme à l'envoi ; rattrapée par le minuteur (déjà photo de profil), elle est aussi retirée du profil, sans
    // jamais être marquée « contrôlée » : la personne repasse par `V7-Verif` (photo à refaire).
    if (verdict.kind === 'noface' || (selfie && verdict.kind === 'unreadable')) {
      if (profile.avatarPath === path) await this.profiles.update(profile.id, { avatarPath: null, avatarCheckedAt: null, selfieVerifiedAt: null, selfiePendingPath: null });
      else if (profile.selfiePendingPath === path) await this.profiles.update(profile.id, { selfiePendingPath: null });
      await this.storage.remove([path]);
      await this.blurs.remove(path);
      return 'retry';
    }
    if (verdict.kind === 'ok' || verdict.kind === 'unreadable') {
      if (profile.avatarPath === path) {
        // Rattrapage (ADR §9) : une photo de build « Plans » en attente, toujours la photo de profil, au verdict `ok`.
        const selfie = verdict.kind === 'ok' && profile.selfiePendingPath === path;
        await this.profiles.update(profile.id, { avatarCheckedAt: now, ...(selfie ? { selfieVerifiedAt: now, selfiePendingPath: null } : {}) });
      }
      return verdict.kind;
    }
    // Le profil d'abord : une vignette que le minuteur écrirait pendant ce temps s'efface d'elle-même (`AvatarBlurs.make`).
    if (profile.avatarPath === path) await this.profiles.update(profile.id, { avatarPath: null, avatarCheckedAt: now, selfieVerifiedAt: null, selfiePendingPath: null });
    await this.storage.remove([path]);
    await this.blurs.remove(path);
    await this.desk.file({
      reporter: null,
      targetUser: profile.id,
      reason: verdict.label === 'MINOR' ? 'mineur' : 'contenu_inapproprie',
      details: `Photo de profil refusée par le filtre (${labelFr(verdict.label)}). La photo a été effacée.`,
      source: 'filter',
      category: verdict.label === 'MINOR' ? 'minor_sexual' : verdict.label === 'THREAT' ? 'threat' : verdict.label === 'HATE' ? 'hate' : 'sexual',
      label: `photo_${verdict.label.toLowerCase()}`,
    });
    return 'rejected';
  }
}

const labelFr = (l: AiModerationLabel): string =>
  ({ OK: 'rien', INSULT: 'insulte', SEXUAL: 'nudité ou contenu sexuel', MINOR: 'personne qui semble mineure', THREAT: 'violence', HATE: 'haine', SPAM: 'publicité ou contact' })[l];
