/**
 * Liens profonds envoyés à l'app (notifications, activités en direct). Le schéma dépend de l'environnement
 * (`APP_LINK_SCHEME`, docs/ENVIRONNEMENTS.md) :
 * - production : `blowy`, déclaré par toutes les builds publiées depuis la première (app.config.ts : `blowy`, puis
 *   `minimoa` et `blowy`) ; les anciennes builds continuent d'ouvrir le bon écran ;
 * - dev (`BLOWY_ENV=staging`) : `minimoa-dev`, le seul schéma de « Minimoa Dev ».
 * Le code écrit les liens en `blowy://…` (forme canonique) ; `appLink` y met le schéma de l'environnement.
 */
export const CANONICAL_SCHEME = 'blowy';

/** Schéma par défaut d'un environnement. */
export const defaultAppLinkScheme = (env: 'local' | 'staging' | 'production'): string => (env === 'staging' ? 'minimoa-dev' : CANONICAL_SCHEME);

/** `blowy://chemin` → `<schéma>://chemin` ; un lien d'un autre schéma (https…) n'est pas touché. */
export function appLink(url: string, scheme: string): string {
  const prefix = `${CANONICAL_SCHEME}:`;
  return scheme === CANONICAL_SCHEME || !url.startsWith(prefix) ? url : `${scheme}:${url.slice(prefix.length)}`;
}
