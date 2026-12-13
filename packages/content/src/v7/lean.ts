/**
 * Build « une idée » (décision du 13 déc. 2026 : le minimoa te présente des gens, plus de plans) : les avantages de
 * Minimoa+ montrés par la feuille (`PlusOffers.leanPerks`), dans l'ordre de `LEAN_PLUS_PERKS`.
 */
import type { LeanPlusPerk } from '@blowy/domain';
import { defineMessages } from '../i18n/core';

export const leanText = defineMessages({
  fr: {
    perks: {
      people_around: 'Voir qui est autour de toi, sur la carte',
      wider_radius: 'Des gens jusqu’à 20 km au lieu de 10',
      more_presentations: '10 personnes présentées par jour au lieu de 3',
      change_city: 'Changer de ville sans bouger',
      more_habits: 'Jusqu’à 6 habitudes',
      more_groups: 'Jusqu’à 10 groupes',
      premium_items: 'Tous les objets premium de la garde-robe',
    } as Record<LeanPlusPerk, string>,
  },
  en: {
    perks: {
      people_around: 'See who’s around you, on the map',
      wider_radius: 'People up to 20 km away instead of 10',
      more_presentations: '10 people introduced a day instead of 3',
      change_city: 'Change cities without moving',
      more_habits: 'Up to 6 habits',
      more_groups: 'Up to 10 groups',
      premium_items: 'All the premium wardrobe items',
    },
  },
  es: {
    perks: {
      people_around: 'Ver quién está a tu alrededor, en el mapa',
      wider_radius: 'Gente hasta a 20 km en lugar de 10',
      more_presentations: '10 personas presentadas al día en lugar de 3',
      change_city: 'Cambiar de ciudad sin moverte',
      more_habits: 'Hasta 6 hábitos',
      more_groups: 'Hasta 10 grupos',
      premium_items: 'Todos los objetos premium del armario',
    },
  },
  pt: {
    perks: {
      people_around: 'Ver quem está ao seu redor, no mapa',
      wider_radius: 'Pessoas até 20 km em vez de 10',
      more_presentations: '10 pessoas apresentadas por dia em vez de 3',
      change_city: 'Mudar de cidade sem sair do lugar',
      more_habits: 'Até 6 hábitos',
      more_groups: 'Até 10 grupos',
      premium_items: 'Todos os objetos premium do guarda-roupa',
    },
  },
  nl: {
    perks: {
      people_around: 'Zien wie er bij je in de buurt is, op de kaart',
      wider_radius: 'Mensen tot 20 km in plaats van 10',
      more_presentations: '10 mensen per dag voorgesteld in plaats van 3',
      change_city: 'Van stad wisselen zonder te verhuizen',
      more_habits: 'Tot 6 gewoontes',
      more_groups: 'Tot 10 groepen',
      premium_items: 'Alle premium items uit de kledingkast',
    },
  },
});
