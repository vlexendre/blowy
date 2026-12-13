/**
 * « Le minimoa te présente des gens » (décision du 13 déc. 2026) : la carte « Autour de toi » (ouverte depuis
 * Rencontres), son entrée dans Rencontres, « J’ai quelqu’un pour toi » sur l'accueil, et la fin de la séance du jour.
 * Les autres textes de la carte et des rencontres restent dans `rencontres.ts` (`carte`, `rencontres`) et `voisins.ts`.
 */
import type { TitleSegment } from '@blowy/ui';

import { messages } from './runtime';

export const autour = messages({
  fr: {
    /** La carte « Autour de toi ». */
    map: {
      title: [{ text: 'AUTOUR ' }, { text: 'DE TOI', dim: true }] as TitleSegment[],
      back: 'Retour',
      /** Sans Minimoa+ : silhouettes floues et un nombre (venu du serveur) ; ce que Minimoa+ ouvre. */
      plusText: 'Vois qui est autour, jusqu’à 20 km.',
      plusEmpty: 'Personne de compatible dans tes 10 km pour l’instant.',
      plusCta: 'Minimoa+',
      heading: 'AUTOUR DE TOI',
      you: 'Toi',
      youA11y: (pet: string): string => `Toi et ${pet}, au centre de tes 10 km`,
      radius: (km: string): string => `${km} KM`,
      silhouetteA11y: 'Un minimoa compatible dans tes 10 km. Minimoa+ montre qui.',
      pinA11y: (name: string): string => `${name}, dans ton quartier. Voir`,
      zoneHint: 'Ouvre la carte détaillée, la liste et le mode discret.',
    },
    /** L'entrée de la carte, en tête de Rencontres. */
    entry: {
      title: 'Autour de toi',
      free: (n: number): string => (n > 0 ? `${n} ${n > 1 ? 'minimoas compatibles' : 'minimoa compatible'} dans tes 10 km` : 'Les minimoas compatibles dans tes 10 km'),
      plus: 'Les minimoas compatibles jusqu’à 20 km',
      a11y: 'Ouvrir la carte « Autour de toi »',
    },
    /** Accueil : une personne présentée aujourd'hui. */
    home: {
      kicker: 'J’ai quelqu’un pour toi',
      title: (pet: string, name: string): string => `${pet} te présente ${name}.`,
      speech: 'J’ai quelqu’un pour toi.',
      a11y: (pet: string, name: string, line: string): string => `${pet} te présente ${name}. ${line}. Ouvrir`,
    },
    /** Fin de la séance du jour. */
    fin: {
      title: 'Séance faite',
      recorded: 'Ta séance est enregistrée.',
      missing: 'Tes rencontres du jour t’attendent.',
      toRencontres: 'Voir tes rencontres',
      home: 'Retour à l’accueil',
    },
    /** Chats : un ancien lien noué autrement que par une présentation (sa date seulement). */
    metOn: (day: string): string => `Rencontrés ${day}`,
    /** Moi : ce que Minimoa+ ouvre, en une ligne. */
    plusRow: 'Voir qui est autour, 20 km, autres villes',
    /** Feuille de Minimoa+ (build « une idée ») : la phrase d'en-tête. */
    plusHeadline: 'Vois qui est autour de toi.',
  },
  en: {
    map: {
      title: [{ text: 'AROUND ' }, { text: 'YOU', dim: true }],
      back: 'Back',
      plusText: 'See who’s around, up to 20 km.',
      plusEmpty: 'No compatible minimoa within 10 km for now.',
      plusCta: 'Minimoa+',
      heading: 'AROUND YOU',
      you: 'You',
      youA11y: (pet: string): string => `You and ${pet}, at the center of your 10 km`,
      radius: (km: string): string => `${km} KM`,
      silhouetteA11y: 'A compatible minimoa within 10 km. Minimoa+ shows who.',
      pinA11y: (name: string): string => `${name}, in your neighborhood. View`,
      zoneHint: 'Opens the detailed map, the list and discreet mode.',
    },
    entry: {
      title: 'Around you',
      free: (n: number): string => (n > 0 ? `${n} compatible ${n === 1 ? 'minimoa' : 'minimoas'} within 10 km` : 'Compatible minimoas within 10 km'),
      plus: 'Compatible minimoas up to 20 km away',
      a11y: 'Open the “Around you” map',
    },
    home: {
      kicker: 'I’ve got someone for you',
      title: (pet: string, name: string): string => `${pet} introduces you to ${name}.`,
      speech: 'I’ve got someone for you.',
      a11y: (pet: string, name: string, line: string): string => `${pet} introduces you to ${name}. ${line}. Open`,
    },
    fin: {
      title: 'Session done',
      recorded: 'Your session is saved.',
      missing: 'Today’s people are waiting for you.',
      toRencontres: 'See your people',
      home: 'Back home',
    },
    metOn: (day: string): string => `Met on ${day}`,
    plusRow: 'See who’s around, 20 km, other cities',
    plusHeadline: 'See who’s around you.',
  },
  es: {
    map: {
      title: [{ text: 'A TU ' }, { text: 'ALREDEDOR', dim: true }],
      back: 'Volver',
      plusText: 'Mira quién está cerca, hasta 20 km.',
      plusEmpty: 'Por ahora, ningún minimoa compatible a menos de 10 km.',
      plusCta: 'Minimoa+',
      heading: 'A TU ALREDEDOR',
      you: 'Tú',
      youA11y: (pet: string): string => `Tú y ${pet}, en el centro de tus 10 km`,
      radius: (km: string): string => `${km} KM`,
      silhouetteA11y: 'Un minimoa compatible en tus 10 km. Minimoa+ muestra quién.',
      pinA11y: (name: string): string => `${name}, en tu barrio. Ver`,
      zoneHint: 'Abre el mapa detallado, la lista y el modo discreto.',
    },
    entry: {
      title: 'A tu alrededor',
      free: (n: number): string => (n > 0 ? `${n} ${n === 1 ? 'minimoa compatible' : 'minimoas compatibles'} a menos de 10 km` : 'Los minimoas compatibles a menos de 10 km'),
      plus: 'Los minimoas compatibles hasta 20 km',
      a11y: 'Abrir el mapa «A tu alrededor»',
    },
    home: {
      kicker: 'Tengo a alguien para ti',
      title: (pet: string, name: string): string => `${pet} te presenta a ${name}.`,
      speech: 'Tengo a alguien para ti.',
      a11y: (pet: string, name: string, line: string): string => `${pet} te presenta a ${name}. ${line}. Abrir`,
    },
    fin: {
      title: 'Sesión hecha',
      recorded: 'Tu sesión está guardada.',
      missing: 'Tus encuentros del día te esperan.',
      toRencontres: 'Ver tus encuentros',
      home: 'Volver al inicio',
    },
    metOn: (day: string): string => `Se conocieron el ${day}`,
    plusRow: 'Ver quién está cerca, 20 km, otras ciudades',
    plusHeadline: 'Mira quién está a tu alrededor.',
  },
  pt: {
    map: {
      title: [{ text: 'AO SEU ' }, { text: 'REDOR', dim: true }],
      back: 'Voltar',
      plusText: 'Veja quem está por perto, até 20 km.',
      plusEmpty: 'Por agora, nenhum minimoa compatível a menos de 10 km.',
      plusCta: 'Minimoa+',
      heading: 'AO SEU REDOR',
      you: 'Você',
      youA11y: (pet: string): string => `Você e ${pet}, no centro dos seus 10 km`,
      radius: (km: string): string => `${km} KM`,
      silhouetteA11y: 'Um minimoa compatível nos seus 10 km. O Minimoa+ mostra quem.',
      pinA11y: (name: string): string => `${name}, no seu bairro. Ver`,
      zoneHint: 'Abre o mapa detalhado, a lista e o modo discreto.',
    },
    entry: {
      title: 'Ao seu redor',
      free: (n: number): string => (n > 0 ? `${n} ${n === 1 ? 'minimoa compatível' : 'minimoas compatíveis'} a menos de 10 km` : 'Os minimoas compatíveis a menos de 10 km'),
      plus: 'Os minimoas compatíveis até 20 km',
      a11y: 'Abrir o mapa “Ao seu redor”',
    },
    home: {
      kicker: 'Tenho alguém para você',
      title: (pet: string, name: string): string => `${pet} te apresenta ${name}.`,
      speech: 'Tenho alguém para você.',
      a11y: (pet: string, name: string, line: string): string => `${pet} te apresenta ${name}. ${line}. Abrir`,
    },
    fin: {
      title: 'Sessão feita',
      recorded: 'Sua sessão está salva.',
      missing: 'Seus encontros do dia esperam por você.',
      toRencontres: 'Ver seus encontros',
      home: 'Voltar ao início',
    },
    metOn: (day: string): string => `Se conheceram ${day}`,
    plusRow: 'Ver quem está por perto, 20 km, outras cidades',
    plusHeadline: 'Veja quem está ao seu redor.',
  },
  nl: {
    map: {
      title: [{ text: 'BIJ JOU ' }, { text: 'IN DE BUURT', dim: true }],
      back: 'Terug',
      plusText: 'Zie wie er in de buurt is, tot 20 km.',
      plusEmpty: 'Voorlopig geen passende minimoa binnen 10 km.',
      plusCta: 'Minimoa+',
      heading: 'OM JE HEEN',
      you: 'Jij',
      youA11y: (pet: string): string => `Jij en ${pet}, midden in je 10 km`,
      radius: (km: string): string => `${km} KM`,
      silhouetteA11y: 'Een passende minimoa binnen 10 km. Minimoa+ laat zien wie.',
      pinA11y: (name: string): string => `${name}, in je buurt. Bekijken`,
      zoneHint: 'Opent de uitgebreide kaart, de lijst en de discrete modus.',
    },
    entry: {
      title: 'Bij jou in de buurt',
      free: (n: number): string => (n > 0 ? `${n} passende ${n === 1 ? 'minimoa' : 'minimoas'} binnen 10 km` : 'Passende minimoas binnen 10 km'),
      plus: 'Passende minimoas tot 20 km',
      a11y: 'De kaart “Bij jou in de buurt” openen',
    },
    home: {
      kicker: 'Ik heb iemand voor je',
      title: (pet: string, name: string): string => `${pet} stelt je voor aan ${name}.`,
      speech: 'Ik heb iemand voor je.',
      a11y: (pet: string, name: string, line: string): string => `${pet} stelt je voor aan ${name}. ${line}. Openen`,
    },
    fin: {
      title: 'Sessie gedaan',
      recorded: 'Je sessie is opgeslagen.',
      missing: 'Je mensen van vandaag wachten op je.',
      toRencontres: 'Je mensen bekijken',
      home: 'Terug naar het begin',
    },
    metOn: (day: string): string => `Ontmoet op ${day}`,
    plusRow: 'Zien wie er in de buurt is, 20 km, andere steden',
    plusHeadline: 'Zie wie er bij je in de buurt is.',
  },
});
