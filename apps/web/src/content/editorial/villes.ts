/**
 * Les pages villes, dans l'ordre de la liste : la France (volume de recherche, docs/SEO.md §2), puis la Belgique, la
 * Suisse et le Luxembourg (docs/SEO.md §4).
 */
import { CITY_SLUGS, type CityPage, type CitySlug } from './types';
import { paris } from './villes/paris';
import { lyon } from './villes/lyon';
import { bordeaux } from './villes/bordeaux';
import { toulouse } from './villes/toulouse';
import { nantes } from './villes/nantes';
import { lille } from './villes/lille';
import { marseille } from './villes/marseille';
import { rennes } from './villes/rennes';
import { montpellier } from './villes/montpellier';
import { nice } from './villes/nice';
import { strasbourg } from './villes/strasbourg';
import { toulon } from './villes/toulon';
import { reims } from './villes/reims';
import { saintEtienne } from './villes/saint-etienne';
import { leHavre } from './villes/le-havre';
import { villeurbanne } from './villes/villeurbanne';
import { dijon } from './villes/dijon';
import { angers } from './villes/angers';
import { grenoble } from './villes/grenoble';
import { nimes } from './villes/nimes';
import { aixEnProvence } from './villes/aix-en-provence';
import { clermontFerrand } from './villes/clermont-ferrand';
import { leMans } from './villes/le-mans';
import { tours } from './villes/tours';
import { brest } from './villes/brest';
import { amiens } from './villes/amiens';
import { annecy } from './villes/annecy';
import { limoges } from './villes/limoges';
import { metz } from './villes/metz';
import { perpignan } from './villes/perpignan';
import { besancon } from './villes/besancon';
import { orleans } from './villes/orleans';
import { rouen } from './villes/rouen';
import { caen } from './villes/caen';
import { bruxelles } from './villes/bruxelles';
import { liege } from './villes/liege';
import { geneve } from './villes/geneve';
import { lausanne } from './villes/lausanne';
import { luxembourg } from './villes/luxembourg';

export const CITIES: Record<CitySlug, CityPage> = { paris, lyon, bordeaux, toulouse, nantes, lille, marseille, rennes, montpellier, nice, strasbourg, toulon, reims, 'saint-etienne': saintEtienne, 'le-havre': leHavre, villeurbanne, dijon, angers, grenoble, nimes, 'aix-en-provence': aixEnProvence, 'clermont-ferrand': clermontFerrand, 'le-mans': leMans, tours, brest, amiens, annecy, limoges, metz, perpignan, besancon, orleans, rouen, caen, bruxelles, liege, geneve, lausanne, luxembourg };
export const CITY_LIST: readonly CityPage[] = CITY_SLUGS.map((s) => CITIES[s]);
export const cityPath = (slug: CitySlug): string => `/se-faire-des-amis/${slug}/`;
