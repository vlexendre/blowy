/**
 * Le portrait de l'inscription (W-A4) : une phrase écrite (jamais générée), composée des fragments des axes nets
 * (`portraitOf` du domaine : au plus trois, ordre fixe ancrage, foyer, élan, rythme, cap). Un fragment par pôle et par
 * axe, accordé au mot de tête de la langue (« une vie », « a life »…). Ton : juste, concret, sans flatterie ni jugement.
 */
import type { PortraitPart, PortraitPole, VisionAxis } from '@blowy/domain';
import { defineMessages } from '../i18n/core';

type Fragments = Record<VisionAxis, Record<PortraitPole, string>>;

interface PortraitDictionary {
  intro: string;
  /** Aucun axe net. */
  none: string;
  /** Tête de phrase (« Une vie »), suivie des fragments séparés par des virgules. */
  head: string;
  fragments: Fragments;
  /** « rester ici ou partir » : l'axe encore flou, en minuscules, pour la carte « Encore flou ». */
  vague: Record<VisionAxis, string>;
  vagueTitle: string;
  vagueEnd: string;
  confirm: string;
  notQuite: string;
}

const fr: PortraitDictionary = {
  intro: 'Voilà ce que j’ai compris de toi',
  none: 'Je commence à peine à te connaître.',
  head: 'Une vie',
  fragments: {
    ancrage: { low: 'posée ici', high: 'prête à partir' },
    foyer: { low: 'libre de tes mouvements', high: 'près des tiens' },
    elan: { low: 'avec du temps pour toi', high: 'avec de grands projets' },
    rythme: { low: 'au calme', high: 'dehors et intense' },
    cap: { low: 'au jour le jour', high: 'bien prévue' },
  },
  vague: {
    foyer: 'liberté ou famille',
    ancrage: 'rester ici ou partir',
    elan: 'temps libre ou projets',
    rythme: 'calme ou dehors',
    cap: 'improviser ou prévoir',
  },
  vagueTitle: 'Encore flou :',
  vagueEnd: 'Ça se précise avec tes réponses du jour.',
  confirm: 'C’est moi',
  notQuite: 'Pas tout à fait',
};

export const portraitText = defineMessages<PortraitDictionary>({
  fr,
  en: {
    intro: 'Here’s what I’ve understood about you',
    none: 'I’m only just getting to know you.',
    head: 'A life',
    fragments: {
      ancrage: { low: 'rooted here', high: 'open to elsewhere' },
      foyer: { low: 'free to come and go', high: 'close to your people' },
      elan: { low: 'with time for yourself', high: 'with big projects' },
      rythme: { low: 'on the calm side', high: 'always on the move' },
      cap: { low: 'day by day', high: 'well planned' },
    },
    vague: { foyer: 'freedom or family', ancrage: 'staying or leaving', elan: 'free time or projects', rythme: 'calm or out and about', cap: 'improvising or planning' },
    vagueTitle: 'Still blurry:',
    vagueEnd: 'It sharpens with your daily answers.',
    confirm: 'That’s me',
    notQuite: 'Not quite',
  },
  es: {
    intro: 'Esto es lo que he entendido de ti',
    none: 'Apenas empiezo a conocerte.',
    head: 'Una vida',
    fragments: {
      ancrage: { low: 'arraigada aquí', high: 'abierta a otros lugares' },
      foyer: { low: 'libre para ir y venir', high: 'cerca de los tuyos' },
      elan: { low: 'con tiempo para ti', high: 'con grandes proyectos' },
      rythme: { low: 'tranquila', high: 'en movimiento' },
      cap: { low: 'al día', high: 'bien planeada' },
    },
    vague: { foyer: 'libertad o familia', ancrage: 'quedarte o irte', elan: 'tiempo libre o proyectos', rythme: 'calma o salir', cap: 'improvisar o prever' },
    vagueTitle: 'Todavía borroso:',
    vagueEnd: 'Se aclara con tus respuestas del día.',
    confirm: 'Soy yo',
    notQuite: 'No del todo',
  },
  pt: {
    intro: 'Isto é o que percebi de ti',
    none: 'Estou só a começar a conhecer-te.',
    head: 'Uma vida',
    fragments: {
      ancrage: { low: 'enraizada aqui', high: 'aberta a outros lugares' },
      foyer: { low: 'livre para ir e vir', high: 'perto dos teus' },
      elan: { low: 'com tempo para ti', high: 'com grandes projetos' },
      rythme: { low: 'tranquila', high: 'em movimento' },
      cap: { low: 'um dia de cada vez', high: 'bem planeada' },
    },
    vague: { foyer: 'liberdade ou família', ancrage: 'ficar ou partir', elan: 'tempo livre ou projetos', rythme: 'calma ou agitação', cap: 'improvisar ou planear' },
    vagueTitle: 'Ainda pouco nítido:',
    vagueEnd: 'Fica mais nítido com as tuas respostas do dia.',
    confirm: 'Sou eu',
    notQuite: 'Não exatamente',
  },
  nl: {
    intro: 'Dit is wat ik van je begrepen heb',
    none: 'Ik leer je nog maar net kennen.',
    head: 'Een leven',
    fragments: {
      ancrage: { low: 'hier geworteld', high: 'open voor elders' },
      foyer: { low: 'vrij om te gaan en staan', high: 'dicht bij je naasten' },
      elan: { low: 'met tijd voor jezelf', high: 'met grote plannen' },
      rythme: { low: 'in alle rust', high: 'vol beweging' },
      cap: { low: 'van dag tot dag', high: 'goed gepland' },
    },
    vague: { foyer: 'vrijheid of gezin', ancrage: 'blijven of vertrekken', elan: 'vrije tijd of plannen', rythme: 'rust of drukte', cap: 'improviseren of plannen' },
    vagueTitle: 'Nog wazig:',
    vagueEnd: 'Het wordt scherper met je dagelijkse antwoorden.',
    confirm: 'Dat ben ik',
    notQuite: 'Niet helemaal',
  },
});

/** La phrase du portrait : « Une vie ancrée ici, près des tiens, avec de grands projets. » (ou `none`). */
export function portraitSentence(t: PortraitDictionary, parts: readonly PortraitPart[]): string {
  if (parts.length === 0) return t.none;
  return `${t.head} ${parts.map((p) => t.fragments[p.axis][p.pole]).join(', ')}.`;
}

/** La carte « Encore flou » : null quand tout est net. */
export function portraitVague(t: PortraitDictionary, vague: readonly VisionAxis[]): { title: string; text: string } | null {
  if (vague.length === 0) return null;
  return { title: t.vagueTitle, text: `${vague.map((a) => t.vague[a]).join(', ')}. ${t.vagueEnd}` };
}
