/**
 * Plans (docs/adr/0001-plans.md) : les phrases du chat du plan, écrites à la lecture dans la langue de chacun (les
 * événements ne gardent que leurs variables : prénom, nom du minimoa). Jamais de genre, jamais la raison d'une attente.
 */
import { TODO, defineMessages } from '../i18n/core';

export const plansText = defineMessages({
  fr: {
    events: {
      seat_joined: (name: string): string => `${name} s’assoit à la table.`,
      seat_left: (name: string): string => `${name} quitte la table.`,
      confirmed: 'C’est confirmé : la tablée est au complet pour ce soir.',
      icebreaker: (minimoa: string): string => `${minimoa} : présentez-vous en une phrase, chacun son tour.`,
      day_of: (minimoa: string): string => `${minimoa} : c’est aujourd’hui. Pensez à vous dire à quoi vous ressemblez.`,
    },
    /** Prénom remplacé quand il ne peut pas être dit (place encore floue). */
    someone: 'Quelqu’un',
  },
  en: TODO,
  es: TODO,
  pt: TODO,
  nl: TODO,
});
