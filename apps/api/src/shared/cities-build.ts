/**
 * L'app qui appelle sait-elle lire une ville quelconque (`cityId`, `openCities`) ? Oui si son build atteint
 * `APP_<PLATEFORME>_CITIES_BUILD`. Hors app identifiée (site, outils, administration), oui. Une build plus ancienne ne
 * connaît que les cinq villes de lancement (`PlanCityZ`) : seules celles-ci lui sont servies (docs/VERSIONING.md,
 * adaptation par build).
 */
import type { AppVersionsEnv } from '../config/app-versions.env';
import { type ClientAppInfo, clientApp } from './client-app';

export function hasCities(versions: AppVersionsEnv, client: ClientAppInfo = clientApp()): boolean {
  if (!client.platform || client.build === null) return true;
  return client.build >= versions[client.platform].citiesBuild;
}
