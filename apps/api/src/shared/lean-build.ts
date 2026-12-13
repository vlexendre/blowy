/**
 * L'app qui appelle est-elle « une idée » (décision du 13 déc. 2026 : plus de plans ; rencontres, carte « Autour de
 * toi », habitudes et groupes de retour) ? Oui si son build atteint `APP_<PLATEFORME>_LEAN_BUILD`. Hors app identifiée
 * (site, outils, export web de développement : ni plateforme ni build), non : rien n'y change de forme (carte gratuite
 * de sa zone, avantages d'avant), l'app « une idée » lit les deux formes (`MapZ.around` absent : les repères de la
 * zone ; `leanPerks` absent : pas de liste). À retirer quand `minSupportedBuild` atteint ce build.
 * Exception de développement : `Env.leanWeb` (local seulement) donne la forme « une idée » à un appel sans build.
 */
import type { AppVersionsEnv } from '../config/app-versions.env';
import { type ClientAppInfo, clientApp } from './client-app';

export function isLean(env: { appVersions: AppVersionsEnv; leanWeb?: boolean }, client: ClientAppInfo = clientApp()): boolean {
  if (env.leanWeb && client.platform === null) return true;
  return buildIsLean(env.appVersions, client.platform, client.build);
}

/** Le dernier build vu d'un compte (notifications, hors requête) est-il « une idée » ? Inconnu : non. */
export function buildIsLean(versions: AppVersionsEnv, platform: string | null, build: number | null): boolean {
  if ((platform !== 'ios' && platform !== 'android') || build === null) return false;
  return build >= versions[platform].leanBuild;
}
