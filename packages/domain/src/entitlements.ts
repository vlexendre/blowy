/**
 * Ce que Minimoa+ ouvre, en un seul endroit. Les autres règles (habitudes, jokers, carte, renommage,
 * bilan, rencontres) lisent ces limites au lieu de tester `plus` elles-mêmes.
 * Savoir si quelqu'un a Minimoa+ reste le rôle de `hasPlus(profile, now)` côté API.
 * Ton chemin (docs/CHEMIN.md) : Minimoa+ ne vend pas de questions (une séance par jour pour tout le monde, plus un
 * bonus gagné par un geste social) ; il vend les gens et un gel de série par semaine au lieu d'un par mois.
 */
import { CHEMIN_STREAK_MILESTONES, type StreakRules } from './rituels/streak';

export interface Entitlements {
  /** Nombre d'habitudes suivies en même temps. */
  habits: 2 | 6;
  /** Jokers de série offerts chaque semaine. */
  jokersPerWeek: 1 | 3;
  /** Toute la carte (sinon : sa zone seulement, ~1,5 km, carte fixe). Anciennes builds ; voir `seeAround` pour la carte d'aujourd'hui. */
  mapEverywhere: boolean;
  /**
   * La carte « Autour de toi » (décision du 13 déc. 2026) : voir les minimoas compatibles autour de soi. Sans Minimoa+ :
   * des silhouettes floues et un compteur, jamais un minimoa ni une position.
   */
  seeAround: boolean;
  /** Rayon des présentations autour de sa zone, en km (10 en gratuit, 20 avec Minimoa+). */
  matchRadiusKm: 10 | 20;
  /** Changer de ville sur la carte sans bouger. */
  changeCity: boolean;
  /** Renommer son minimoa sans attendre 60 jours. */
  freeRename: boolean;
  /** Bilan de la semaine détaillé (axes sur 4 semaines, audit de chaque lien). */
  detailedReview: boolean;
  /** Rencontres supplémentaires par jour, ajoutées au quota qui dépend de la forme du minimoa (0 sans Minimoa+). Ancien modèle. */
  encounterBonus: 0 | 1;
  /** Personnes que le minimoa présente chaque jour (maquette V7 : 3, ou 10 avec Minimoa+), quelle que soit sa forme. */
  presentationsPerDay: 3 | 10;
  /** Objets premium de la garde-robe. */
  premiumItems: boolean;
  /** Groupes à la fois, membre ou en formation (spéc §26). */
  groups: 2 | 10;
  /** Ton chemin : gels de série (1 par mois en gratuit, 1 par semaine avec Minimoa+). */
  cheminFreezes: { period: 'week' | 'month'; perPeriod: 1 };
  /** Ton chemin : rapport détaillé du profil. */
  detailedProfile: boolean;
  /** Plans : un plan posé par semaine (lundi → dimanche) en gratuit, un par jour avec Minimoa+ (ADR 0001 §1). */
  plansPosed: 'week' | 'day';
  /** Plans : « Ta personne du jour » (1, ou 3 avec Minimoa+). */
  peopleOfDay: 1 | 3;
  /** Plans (ADR 0001 C10) : les visages des plans qu'on voit, nets avant la confirmation (sans les prénoms). */
  planFaces: boolean;
}

const FREE: Entitlements = Object.freeze({
  habits: 2,
  jokersPerWeek: 1,
  mapEverywhere: false,
  seeAround: false,
  matchRadiusKm: 10,
  changeCity: false,
  freeRename: false,
  detailedReview: false,
  encounterBonus: 0,
  presentationsPerDay: 3,
  premiumItems: false,
  groups: 2,
  cheminFreezes: Object.freeze({ period: 'month', perPeriod: 1 }),
  detailedProfile: false,
  plansPosed: 'week',
  peopleOfDay: 1,
  planFaces: false,
});

const PLUS: Entitlements = Object.freeze({
  habits: 6,
  jokersPerWeek: 3,
  mapEverywhere: true,
  seeAround: true,
  matchRadiusKm: 20,
  changeCity: true,
  freeRename: true,
  detailedReview: true,
  encounterBonus: 1,
  presentationsPerDay: 10,
  premiumItems: true,
  groups: 10,
  cheminFreezes: Object.freeze({ period: 'week', perPeriod: 1 }),
  detailedProfile: true,
  plansPosed: 'day',
  peopleOfDay: 3,
  planFaces: true,
});

/** Limites selon l'abonnement. Pur : `plus` vient de `hasPlus(profile, now)`. */
export function entitlements(plus: boolean): Entitlements {
  return plus ? PLUS : FREE;
}

/** Ce que Minimoa+ ajoute, dans l'ordre où le paywall le présente (clés de texte dans `@blowy/content`). */
export const PLUS_PERKS = ['more_encounters', 'map_everywhere', 'streak_jokers', 'more_habits', 'detailed_review', 'free_rename', 'premium_items'] as const;
/**
 * Avantages montrés aux builds « Plans » (ADR 0001 §13 et C10) : ceux des fonctions supprimées sortent de la feuille.
 * Les anciennes builds gardent `PLUS_PERKS`.
 */
export const PLANS_PLUS_PERKS = ['plan_faces', 'other_cities', 'plans_daily', 'people_of_day', 'premium_items'] as const;
export type PlansPlusPerk = (typeof PLANS_PLUS_PERKS)[number];
/**
 * Avantages montrés aux builds « une idée » (décision du 13 déc. 2026 : plus de plans) : voir qui est autour, jusqu'à
 * 20 km au lieu de 10, plus de présentations, changer de ville, puis le reste. Les anciennes builds gardent les leurs.
 */
export const LEAN_PLUS_PERKS = ['people_around', 'wider_radius', 'more_presentations', 'change_city', 'more_habits', 'more_groups', 'premium_items'] as const;
export type LeanPlusPerk = (typeof LEAN_PLUS_PERKS)[number];
export type PlusPerk = (typeof PLUS_PERKS)[number];
/** Ancien nom gardé pour les textes des anciennes builds. */
export type LegacyPlusPerk = PlusPerk;

/** Règles de la série pour une personne passée à Ton chemin (gels selon l'abonnement, paliers 7, 30, 100, 365). */
export const cheminStreakRules = (plus: boolean): StreakRules => ({ ...entitlements(plus).cheminFreezes, milestones: CHEMIN_STREAK_MILESTONES });
