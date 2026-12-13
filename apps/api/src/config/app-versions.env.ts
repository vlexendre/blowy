/**
 * Versions de l'app servies par l'API (docs/VERSIONING.md). Par plateforme :
 * - `APP_<PLATEFORME>_MIN_SUPPORTED_BUILD` : sous ce numéro de build, réponse `426 app_update_required` (0 ou absent :
 *   aucun minimum) ;
 * - `APP_<PLATEFORME>_LATEST_BUILD` : dernier build publié, au-dessous un bandeau propose la mise à jour (0 : aucun) ;
 * - `APP_<PLATEFORME>_STORE_URL` : fiche du magasin (iPhone : la fiche de Minimoa par défaut) ;
 * - `APP_<PLATEFORME>_CHEMIN_BUILD` : premier build qui a « Ton chemin » (docs/CHEMIN.md). À partir de lui, le défi du
 *   jour n'est plus proposé et le rappel du matin parle de la séance du jour. Défaut très haut : inactif.
 * - `APP_<PLATEFORME>_ADA_BUILD` : premier build de la version simplifiée (docs/ADA-2027.md) d'où ligue, défis,
 *   habitudes avec photo, bilans et groupes sont retirés. À partir de lui, l'API n'envoie plus leurs notifications
 *   (`shared/ada-build.ts`) et le build a forcément Ton chemin. Défaut très haut : inactif. Les numéros de build sont
 *   ceux d'EAS (`appVersionSource: remote`) : à renseigner à la sortie, comme `APP_<PLATEFORME>_CHEMIN_BUILD`.
 * - `APP_<PLATEFORME>_PLANS_BUILD` : premier build « Plans » (docs/adr/0001-plans.md §2) : à partir de lui, `Me.plans`
 *   est rendu (`shared/plans-build.ts`). Défaut très haut : inactif.
 * - `APP_<PLATEFORME>_CITIES_BUILD` : premier build qui sait lire une ville quelconque (`cityId`, `openCities`) : à partir
 *   de lui, toutes les villes ouvertes lui sont servies ; en dessous, seulement les cinq villes de lancement
 *   (`shared/cities-build.ts`). Défaut très haut : inactif.
 * - `APP_<PLATEFORME>_LEAN_BUILD` : premier build « une idée » (décision du 13 déc. 2026 : plus de plans ; rencontres,
 *   carte « Autour de toi », habitudes et groupes de retour) : à partir de lui, la carte gratuite ne montre que des
 *   silhouettes (`MapZ.around`), le paywall lit `leanPerks`, et les notifications des groupes (et les premiers pas des habitudes) lui
 *   reviennent (`shared/lean-build.ts`). Défaut très haut : inactif.
 */
import type { AppBuildPolicy, AppPlatform } from '@blowy/domain';
import { z } from 'zod';

export const DEFAULT_IOS_STORE_URL = 'https://apps.apple.com/fr/app/minimoa/id6833895780';

const emptyToUndefined = (v: unknown): unknown => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const build = z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(999_999_999).default(0));
const url = z.preprocess(emptyToUndefined, z.string().url().optional());
/** Désactivé par défaut : aucun build n'atteint ce numéro. */
export const CHEMIN_BUILD_OFF = 999_999_999;
const cheminBuild = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(CHEMIN_BUILD_OFF).default(CHEMIN_BUILD_OFF));
/** Désactivé par défaut : aucun build n'atteint ce numéro. */
export const ADA_BUILD_OFF = 999_999_999;
const adaBuild = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(ADA_BUILD_OFF).default(ADA_BUILD_OFF));
/** Désactivé par défaut : aucun build n'atteint ce numéro. */
export const PLANS_BUILD_OFF = 999_999_999;
const plansBuild = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(PLANS_BUILD_OFF).default(PLANS_BUILD_OFF));
/** Désactivé par défaut : aucun build n'atteint ce numéro. */
export const CITIES_BUILD_OFF = 999_999_999;
const citiesBuild = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(CITIES_BUILD_OFF).default(CITIES_BUILD_OFF));
/** Désactivé par défaut : aucun build n'atteint ce numéro. */
export const LEAN_BUILD_OFF = 999_999_999;
const leanBuild = z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(LEAN_BUILD_OFF).default(LEAN_BUILD_OFF));

const Schema = z.object({
  APP_IOS_MIN_SUPPORTED_BUILD: build,
  APP_IOS_LATEST_BUILD: build,
  APP_IOS_STORE_URL: url,
  APP_ANDROID_MIN_SUPPORTED_BUILD: build,
  APP_ANDROID_LATEST_BUILD: build,
  APP_ANDROID_STORE_URL: url,
  APP_IOS_CHEMIN_BUILD: cheminBuild,
  APP_ANDROID_CHEMIN_BUILD: cheminBuild,
  APP_IOS_ADA_BUILD: adaBuild,
  APP_ANDROID_ADA_BUILD: adaBuild,
  APP_IOS_PLANS_BUILD: plansBuild,
  APP_ANDROID_PLANS_BUILD: plansBuild,
  APP_IOS_CITIES_BUILD: citiesBuild,
  APP_ANDROID_CITIES_BUILD: citiesBuild,
  APP_IOS_LEAN_BUILD: leanBuild,
  APP_ANDROID_LEAN_BUILD: leanBuild,
});

export interface AppPlatformVersions extends AppBuildPolicy {
  storeUrl: string | null;
  /** Premier build avec Ton chemin (CHEMIN_BUILD_OFF : inactif). */
  cheminBuild: number;
  /** Premier build de la version simplifiée, docs/ADA-2027.md (ADA_BUILD_OFF : inactif). */
  adaBuild: number;
  /** Premier build « Plans », docs/adr/0001-plans.md (PLANS_BUILD_OFF : inactif). */
  plansBuild: number;
  /** Premier build qui lit une ville quelconque (CITIES_BUILD_OFF : inactif). */
  citiesBuild: number;
  /** Premier build « une idée », sans plans (LEAN_BUILD_OFF : inactif). */
  leanBuild: number;
}
export type AppVersionsEnv = Record<AppPlatform, AppPlatformVersions>;

export function loadAppVersionsEnv(source: Record<string, string | undefined>): AppVersionsEnv {
  const parsed = Schema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.') || 'env'} : ${i.message}`).join(' ; ');
    throw new Error(`configuration invalide — ${details}`);
  }
  const e = parsed.data;
  const out: AppVersionsEnv = {
    ios: { minSupportedBuild: e.APP_IOS_MIN_SUPPORTED_BUILD, latestBuild: e.APP_IOS_LATEST_BUILD, storeUrl: e.APP_IOS_STORE_URL ?? DEFAULT_IOS_STORE_URL, cheminBuild: e.APP_IOS_CHEMIN_BUILD, adaBuild: e.APP_IOS_ADA_BUILD, plansBuild: e.APP_IOS_PLANS_BUILD, citiesBuild: e.APP_IOS_CITIES_BUILD, leanBuild: e.APP_IOS_LEAN_BUILD },
    android: { minSupportedBuild: e.APP_ANDROID_MIN_SUPPORTED_BUILD, latestBuild: e.APP_ANDROID_LATEST_BUILD, storeUrl: e.APP_ANDROID_STORE_URL ?? null, cheminBuild: e.APP_ANDROID_CHEMIN_BUILD, adaBuild: e.APP_ANDROID_ADA_BUILD, plansBuild: e.APP_ANDROID_PLANS_BUILD, citiesBuild: e.APP_ANDROID_CITIES_BUILD, leanBuild: e.APP_ANDROID_LEAN_BUILD },
  };
  for (const v of Object.values(out)) {
    // L'app « une idée » est bâtie sur « Plans » (séance du jour `/v1/seance`, villes) et sur la version simplifiée :
    // son seuil seul suffit, sans quoi un seuil oublié lui fermerait la séance du jour (404).
    v.plansBuild = Math.min(v.plansBuild, v.leanBuild);
    v.citiesBuild = Math.min(v.citiesBuild, v.leanBuild);
    v.adaBuild = Math.min(v.adaBuild, v.plansBuild);
  }
  for (const [platform, v] of Object.entries(out)) {
    // Un minimum au-dessus du dernier build publié bloquerait tout le monde, même les personnes à jour.
    if (v.latestBuild > 0 && v.minSupportedBuild > v.latestBuild) {
      const P = platform.toUpperCase();
      throw new Error(`configuration invalide — APP_${P}_MIN_SUPPORTED_BUILD (${v.minSupportedBuild}) dépasse APP_${P}_LATEST_BUILD (${v.latestBuild})`);
    }
  }
  return out;
}
