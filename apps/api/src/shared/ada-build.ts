/**
 * Version simplifiée de l'app (docs/ADA-2027.md) : ligue, défi du jour, habitudes avec photo, bilans et groupes en sont
 * supprimés. L'API garde leurs routes pour les anciennes versions, mais n'envoie plus leurs notifications aux comptes
 * dont la dernière app vue (build retenu par Ton chemin, comme le rappel du matin) atteint
 * `APP_<PLATEFORME>_ADA_BUILD` : une notification qui mène à un écran disparu serait une fonction cachée.
 * Les anciennes versions continuent de les recevoir. À retirer quand `minSupportedBuild` atteint ce build.
 */
import { firstStepOf } from '@blowy/content';
import type { NotificationKindKey } from '@blowy/domain';
import type { AppVersionsEnv } from '../config/app-versions.env';

/** Le build retenu est-il de la version simplifiée ? Inconnu (jamais vu, site, outils) : non. */
export function buildIsAda(versions: AppVersionsEnv, platform: string | null, build: number | null): boolean {
  if ((platform !== 'ios' && platform !== 'android') || build === null) return false;
  return build >= versions[platform].adaBuild;
}

/** Types dont l'écran n'existe plus dans la version simplifiée. */
export const RETIRED_NOTIFICATION_KINDS: ReadonlySet<NotificationKindKey> = new Set<NotificationKindKey>([
  'league',
  'habit_proof',
  'weekly_review',
  'group_invite',
  'together_proposal',
  'group_message',
  'group_life_lost',
  'group_asleep',
  'group_joined',
  // « Un mot pour un lien » venait du lien qui perdait ses vies : la mécanique est retirée (ADA-2027 item 27) et l'API
  // ne l'envoie plus à personne. Garde-fou si une file en contenait encore une.
  'link_in_danger',
]);

/** Premiers pas dont l'écran n'existe plus (habitudes, groupes) ; une ancienne clé (`d3`…) garde son ancien sujet. */
const RETIRED_FIRST_STEPS: ReadonlySet<string> = new Set(['habit', 'group']);

/**
 * Une notification sans écran dans la version simplifiée : les types retirés ; le défi du jour et la série en danger
 * hors Ton chemin (seuls la séance et son rappel du soir, `step: 'chemin'`, restent) ; les premiers pas « habitude » et
 * « groupe ».
 */
export function isRetiredNotification(kind: NotificationKindKey, vars: Readonly<Record<string, string>>): boolean {
  if (RETIRED_NOTIFICATION_KINDS.has(kind)) return true;
  if (kind === 'daily_challenge' || kind === 'streak_in_danger') return vars.step !== 'chemin';
  if (kind === 'first_steps') return RETIRED_FIRST_STEPS.has(firstStepOf(vars.step ?? ''));
  return false;
}

/**
 * Revenus dans la build « une idée » (décision du 13 déc. 2026 : habitudes et groupes de retour, `shared/lean-build.ts`) :
 * les notifications des groupes, et les premiers pas des habitudes et des groupes. La preuve d'habitude en photo n'y
 * est pas (« C’est fait » sans photo) : `habit_proof` reste retiré, comme la ligue, les bilans et le défi hors chemin.
 */
const BACK_IN_LEAN: ReadonlySet<NotificationKindKey> = new Set<NotificationKindKey>([
  'group_invite',
  'together_proposal',
  'group_message',
  'group_life_lost',
  'group_asleep',
  'group_joined',
]);

export function isBackInLean(kind: NotificationKindKey, vars: Readonly<Record<string, string>>): boolean {
  if (BACK_IN_LEAN.has(kind)) return true;
  if (kind === 'first_steps') return RETIRED_FIRST_STEPS.has(firstStepOf(vars.step ?? ''));
  return false;
}
