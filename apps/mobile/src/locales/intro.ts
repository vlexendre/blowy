/**
 * Film d'ouverture (premier lancement, avant la bienvenue) : les mots du film, dans l'ordre de la partition
 * (`features/intro/partition.ts`). Titres en capitales écrits en capitales ; un titre sur plusieurs lignes est un
 * tableau (une ligne par élément). « Nino » est le personnage de la marque. Le titre de fin est celui de la bienvenue
 * (`onboarding.welcome.title`) : le film se termine sur le vrai écran.
 */
import { messages } from './runtime';

export const intro = messages({
  fr: {
    /** Ce que dit VoiceOver du film, en une phrase. */
    label: 'Film d’ouverture de Minimoa. Nino, ton entremetteur social, te présente ceux qui partagent ta vision.',
    skip: 'Passer',
    ready: 'On y va ?',
    swipe: 'SWIPER.',
    like: 'LIKER.',
    scroll: 'SCROLLER.',
    still: ['ET', 'TOUJOURS', 'PERSONNE.'],
    what: 'Et si quelqu’un cherchait pour toi ?',
    meet: 'VOICI NINO.',
    learns: 'Il apprend ce que tu veux de la vie.',
    introduces: 'Il te présente ceux qui partagent ta vision.',
  },
  en: {
    label: 'Minimoa opening film. Nino, your social matchmaker, introduces you to people who share your vision.',
    skip: 'Skip',
    ready: 'Ready?',
    swipe: 'SWIPE.',
    like: 'LIKE.',
    scroll: 'SCROLL.',
    still: ['AND', 'STILL', 'NO ONE.'],
    what: 'What if someone looked for you?',
    meet: 'MEET NINO.',
    learns: 'It learns what you want from life.',
    introduces: 'It introduces people who share your vision.',
  },
  es: {
    label: 'Película de apertura de Minimoa. Nino, tu conector social, te presenta a quienes comparten tu visión.',
    skip: 'Saltar',
    ready: '¿Vamos?',
    swipe: 'DESLIZAR.',
    like: 'DAR LIKE.',
    scroll: 'SCROLLEAR.',
    still: ['Y', 'AÚN', 'NADIE.'],
    what: '¿Y si alguien buscara por ti?',
    meet: 'ESTE ES NINO.',
    learns: 'Aprende lo que quieres de la vida.',
    introduces: 'Te presenta a quienes comparten tu visión.',
  },
  pt: {
    label: 'Filme de abertura do Minimoa. Nino, seu elo social, te apresenta quem compartilha sua visão.',
    skip: 'Pular',
    ready: 'Bora?',
    swipe: 'DESLIZAR.',
    like: 'CURTIR.',
    scroll: 'ROLAR.',
    still: ['E', 'AINDA', 'NINGUÉM.'],
    what: 'E se alguém procurasse por você?',
    meet: 'ESTE É O NINO.',
    learns: 'Ele aprende o que você quer da vida.',
    introduces: 'Ele te apresenta quem compartilha sua visão.',
  },
  nl: {
    label: 'Openingsfilm van Minimoa. Nino, jouw sociale koppelaar, stelt je voor aan mensen die jouw visie delen.',
    skip: 'Overslaan',
    ready: 'Klaar?',
    swipe: 'SWIPEN.',
    like: 'LIKEN.',
    scroll: 'SCROLLEN.',
    still: ['EN NOG', 'STEEDS', 'NIEMAND.'],
    what: 'Wat als iemand voor jou zocht?',
    meet: 'DIT IS NINO.',
    learns: 'Hij leert wat jij van het leven wilt.',
    introduces: 'Hij stelt je voor aan wie jouw visie deelt.',
  },
});
