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
    /** Avantages de Minimoa+ montrés aux builds « Plans » (ADR §13 et C10). */
    perks: {
      plan_faces: 'Les visages des plans, nets avant la confirmation',
      other_cities: 'Les plans des quatre autres villes',
      plans_daily: 'Un plan posé par jour au lieu d’un par semaine',
      people_of_day: '3 personnes du jour au lieu d’une',
    },
    /** « Personnes bloquées » : un blocage fait depuis une tablée, sans prénom ni visage. */
    blocked: {
      ofPlan: (title: string, date: string): string => `Une personne du plan « ${title} » · ${date}`,
      ofPlanOn: (date: string): string => `Une personne d’un plan du ${date}`,
    },
    /** Réglages des notifications (builds « Plans ») : les deux interrupteurs des plans. */
    notify: {
      plans: 'Tes plans',
      planChat: 'Le chat de tes plans',
    },
    /** Les cinq questions de l'inscription (maquette §3.12) : la question, et pour chaque choix son libellé et sa ligne. */
    tastes: {
      envie: {
        text: 'Ce soir, tu as envie de quoi ?',
        choices: {
          verre: { label: 'Un verre qui s’éternise', hint: 'On refait le monde, on rentre tard.' },
          activite: { label: 'Un truc à faire', hint: 'Un jeu, une expo, une balade. On parle après.' },
        },
      },
      table: {
        text: 'À une table de six, tu fais quoi ?',
        choices: {
          lance: { label: 'Je lance les sujets', hint: 'Le silence, très peu pour moi.' },
          ecoute: { label: 'J’écoute d’abord', hint: 'Puis je place la bonne phrase.' },
        },
      },
      quartier: {
        text: 'Ton quartier, tu le connais comment ?',
        choices: {
          par_coeur: { label: 'Par cœur', hint: 'J’ai mes adresses, je les donne.' },
          arrive: { label: 'Je viens d’arriver', hint: 'Montrez-moi tout.' },
        },
      },
      curiosite: {
        text: 'Un inconnu te parle de sa passion pour les trains.',
        choices: {
          tout_savoir: { label: 'Je veux tout savoir', hint: 'Les horaires aussi.' },
          sortie: { label: 'Je cherche la sortie', hint: 'Poliment.' },
        },
      },
      fin: {
        text: 'Un bon plan, ça finit quand ?',
        choices: {
          tot: { label: 'Tôt, je me lève demain', hint: 'Et je l’assume.' },
          on_verra: { label: 'On verra bien', hint: 'Personne ne regarde l’heure.' },
        },
      },
    },
    /** « Ce que Nino sait de toi » : une puce par réponse (maquette §3.12, `fin`). */
    summary: {
      envie: { verre: 'Un verre qui s’éternise', activite: 'Un truc à faire' },
      table: { lance: 'Tu lances les sujets', ecoute: 'Tu écoutes d’abord' },
      quartier: { par_coeur: 'Tu connais ton quartier par cœur', arrive: 'Tu viens d’arriver dans le quartier' },
      curiosite: { tout_savoir: 'Tu veux tout savoir', sortie: 'Tu choisis tes sujets' },
      fin: { tot: 'Tu rentres tôt', on_verra: 'Tu ne regardes pas l’heure' },
    },
    /** Titre refusé : la vraie raison (maquette §9.10, 4), sans jamais répéter le titre. */
    titleRefused: {
      length: 'Un titre de 3 à 60 caractères.',
      emoji: 'Pas d’emoji dans le titre : les mots suffisent.',
      home: 'Un plan se passe dans un lieu public, jamais chez quelqu’un.',
      intoxication: 'Pas d’alcool à volonté ni de drogue dans le titre.',
      seduction: 'Un plan sert à se faire des amis, pas à draguer.',
      targeting: 'Tout le monde peut venir : le titre ne trie personne.',
      sale: 'Pas de vente ni de publicité dans un plan.',
      content: 'Ce titre ne passe pas. Garde l’absurde, enlève le reste.',
    },
    /** « Pourquoi Nino te le montre » (lot 1 : goûts, proximité, urgence ; une phrase née d'un fait). */
    why: {
      almost: 'Il manque une personne pour que ce plan se fasse.',
      near: 'C’est juste à côté de chez toi.',
      drink: 'Un verre qui s’éternise : c’est ce que tu aimes.',
      activity: 'Un truc à faire : c’est ce que tu aimes.',
      early: 'Ça commence tôt, tu rentreras tôt.',
    },
  },
  en: TODO,
  es: TODO,
  pt: TODO,
  nl: TODO,
});
