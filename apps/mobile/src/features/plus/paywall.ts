/**
 * Minimoa+ (W-B8), la partie pure de la feuille : l'avantage mis en tête selon le point d'entrée, et la frise de
 * l'essai avec ses vraies dates (le rappel seulement s'il part vraiment).
 */
import type { Paywall } from '@blowy/contract';
import { type PlusTrigger, trialReminderAt } from '@blowy/domain';
import type { PlusTimelineStep, VerreName } from '@blowy/ui';

import { plus as t } from '../../locales/plus';
import { formatDate } from '../../locales/runtime';

type PlusReason = PlusTrigger;

/** Les trois avantages de la feuille (W-B8) et leur objet de verre ; ce sont ceux de Minimoa+ dans cette app. */
type NightPerk = 'people_around' | 'wider_radius' | 'change_city';
export const PERK_VERRE: Record<NightPerk, VerreName> = { wider_radius: 'balle', people_around: 'repere', change_city: 'maison' };
/**
 * L'avantage mis en tête dépend d'où l'on vient : la carte → « Vois qui est autour » ; le choix d'une ville →
 * « Change de ville » ; ailleurs → « Jusqu'à 20 km ».
 */
export function perkOrder(reason: PlusReason): readonly NightPerk[] {
  if (reason === 'map') return ['people_around', 'wider_radius', 'change_city'];
  if (reason === 'change_city') return ['change_city', 'wider_radius', 'people_around'];
  return ['wider_radius', 'people_around', 'change_city'];
}
const DAY_MS = 86_400_000;
const dayMonth = (d: Date | string): string => formatDate(d, { day: 'numeric', month: 'long' });

/**
 * Frise de l'essai (W-B8) : aujourd'hui, le rappel (seulement si le serveur l'envoie vraiment : `BillingJobs`, deux
 * jours avant la fin, en notification et par e-mail), la fin de l'essai et le montant prélevé ensuite.
 */
export function trialTimeline(now: Date, trialDays: number, renewal: string, petName: string, paywallTrial: Paywall['trial'] | undefined): PlusTimelineStep[] {
  const end = new Date(now.getTime() + trialDays * DAY_MS);
  const remindAt = new Date(trialReminderAt(end.toISOString()));
  const reminded = !!paywallTrial && paywallTrial.reminderDay < paywallTrial.days && remindAt.getTime() > now.getTime();
  return [
    { key: 'today', when: t.nuit.today, what: t.nuit.todayWhat },
    ...(reminded ? [{ key: 'remind', when: dayMonth(remindAt), what: t.nuit.remindWhat(petName) }] : []),
    { key: 'end', when: dayMonth(end), what: renewal },
  ];
}
