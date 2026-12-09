/**
 * L'app qui appelle a-t-elle « Plans » (docs/adr/0001-plans.md §2) ? Oui si son build atteint
 * `APP_<PLATEFORME>_PLANS_BUILD`. Hors app identifiée (site, outils, export web de développement : ni plateforme ni
 * build), oui aussi : rien n'y est caché, et les anciennes builds, elles, s'identifient (en-têtes ou agent d'iOS).
 * Les anciennes builds ne reçoivent ainsi aucune forme nouvelle (`Me.plans`), et n'appellent pas les routes des plans.
 */
import type { AppVersionsEnv } from '../config/app-versions.env';
import { type ClientAppInfo, clientApp } from './client-app';

export function hasPlans(versions: AppVersionsEnv, client: ClientAppInfo = clientApp()): boolean {
  if (!client.platform || client.build === null) return true;
  return client.build >= versions[client.platform].plansBuild;
}
