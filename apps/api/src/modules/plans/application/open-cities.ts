/**
 * Villes ouvertes (fondateur, 10/12) : la liste vient de `open_cities`, gérée dans l'administration (ouvrir, fermer),
 * lue avec un cache court (une minute ; vidé à chaque changement fait par cette instance). Les règles (ville d'un
 * point, ville la plus proche) sont dans le domaine, qui reçoit la liste en paramètre. Base injoignable : les cinq
 * villes de lancement (jamais de panne du Quartier pour une lecture de réglage).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { LAUNCH_CITIES, type OpenCity, isPlanCity } from '@blowy/domain';
import type { Env } from '../../../config/env';
import type { Clock } from '../../../shared/clock';
import { hasCities } from '../../../shared/cities-build';
import { CLOCK, ENV } from '../../../shared/tokens';
import type { OpenCitiesRepository, OpenCityRecord } from '../ports';
import { OPEN_CITIES } from '../tokens';

const CACHE_MS = 60_000;

export const toOpenCity = (r: OpenCityRecord): OpenCity => ({ id: r.id, name: r.name, departement: r.departement, center: { lat: r.centerLat, lng: r.centerLng }, radiusKm: r.radiusKm });

@Injectable()
export class OpenCities {
  private readonly logger = new Logger(OpenCities.name);
  private cache: { at: number; cities: OpenCity[] } | null = null;

  constructor(
    @Inject(OPEN_CITIES) private readonly store: OpenCitiesRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Toutes les villes ouvertes. */
  async all(): Promise<OpenCity[]> {
    const now = this.clock.now().getTime();
    if (this.cache && now - this.cache.at < CACHE_MS) return this.cache.cities;
    try {
      const cities = (await this.store.listAll()).filter((c) => c.open).map(toOpenCity);
      this.cache = { at: now, cities };
      return cities;
    } catch (err) {
      this.logger.warn(`villes ouvertes illisibles, repli sur les cinq villes : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
      return [...LAUNCH_CITIES];
    }
  }

  /** Les villes ouvertes que l'app qui appelle sait lire (une ancienne build : les cinq villes de lancement seulement). */
  async forClient(): Promise<OpenCity[]> {
    const cities = await this.all();
    return hasCities(this.env.appVersions) ? cities : cities.filter((c) => isPlanCity(c.id));
  }

  /** Le dépôt (administration : toutes les villes, ouvrir, fermer). */
  repo(): OpenCitiesRepository {
    return this.store;
  }

  /** Après un changement (administration) : la prochaine lecture relit la base. */
  invalidate(): void {
    this.cache = null;
  }
}
