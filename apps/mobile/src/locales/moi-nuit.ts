/** Onglet Moi (W-B7) : la tête (depuis quand vous êtes ensemble), trois chiffres, les lignes à objet de verre. */
import { TODO } from '@blowy/content';

import { messages, plural } from './runtime';

export const moiNuit = messages({
  fr: {
    since: (pet: string, n: number): string => (n <= 1 ? `Avec ${pet} depuis aujourd’hui` : `Avec ${pet} depuis ${n} ${plural(n, { one: 'jour', other: 'jours' })}`),
    stats: {
      links: (n: number): string => plural(n, { one: 'lien', other: 'liens' }),
      streak: 'jours d’affilée',
      items: (n: number): string => plural(n, { one: 'objet', other: 'objets' }),
    },
    vision: { title: 'Ta vision', done: 'Cinq axes, affinés par tes réponses', todo: 'Douze questions, deux minutes' },
    wardrobe: { title: 'Garde-robe', sub: (n: number): string => `${n} ${plural(n, { one: 'objet', other: 'objets' })}` },
    settings: { title: 'Réglages', sub: 'Compte, alertes, mode discret' },
    head: (name: string, age: number | undefined): string => (age === undefined ? name : `${name}, ${age} ans`),
    wardrobeNew: (n: number, fresh: number): string => `${n} ${plural(n, { one: 'objet', other: 'objets' })}, ${fresh} ${plural(fresh, { one: 'nouveau', other: 'nouveaux' })}`,
    visionPage: { title: 'Ta vision', retake: 'Repasser le test', empty: 'Pas encore de vision : douze questions, deux minutes.' },
  },
  en: {
    since: (pet: string, n: number): string => (n <= 1 ? `With ${pet} since today` : `With ${pet} for ${n} ${plural(n, { one: 'day', other: 'days' })}`),
    stats: {
      links: (n: number): string => plural(n, { one: 'link', other: 'links' }),
      streak: 'days in a row',
      items: (n: number): string => plural(n, { one: 'item', other: 'items' }),
    },
    vision: { title: 'Your vision', done: 'Five axes, sharpened by your answers', todo: 'Twelve questions, two minutes' },
    wardrobe: { title: 'Wardrobe', sub: (n: number): string => `${n} ${plural(n, { one: 'item', other: 'items' })}` },
    settings: { title: 'Settings', sub: 'Account, alerts, discreet mode' },
    head: (name: string, age: number | undefined): string => (age === undefined ? name : `${name}, ${age}`),
    wardrobeNew: (n: number, fresh: number): string => `${n} ${plural(n, { one: 'item', other: 'items' })}, ${fresh} new`,
    visionPage: { title: 'Your vision', retake: 'Retake the test', empty: 'No vision yet: twelve questions, two minutes.' },
  },
  es: {
    since: (pet: string, n: number): string => (n <= 1 ? `Con ${pet} desde hoy` : `Con ${pet} desde hace ${n} ${plural(n, { one: 'día', other: 'días' })}`),
    stats: {
      links: (n: number): string => plural(n, { one: 'vínculo', other: 'vínculos' }),
      streak: 'días seguidos',
      items: (n: number): string => plural(n, { one: 'objeto', other: 'objetos' }),
    },
    vision: { title: 'Tu visión', done: 'Cinco ejes, afinados por tus respuestas', todo: 'Doce preguntas, dos minutos' },
    wardrobe: { title: 'Armario', sub: (n: number): string => `${n} ${plural(n, { one: 'objeto', other: 'objetos' })}` },
    settings: { title: 'Ajustes', sub: 'Cuenta, avisos, modo discreto' },
    head: (name: string, age: number | undefined): string => (age === undefined ? name : `${name}, ${age} años`),
    wardrobeNew: (n: number, fresh: number): string => `${n} ${plural(n, { one: 'objeto', other: 'objetos' })}, ${fresh} ${plural(fresh, { one: 'nuevo', other: 'nuevos' })}`,
    visionPage: { title: 'Tu visión', retake: 'Repetir el test', empty: 'Aún no hay visión: doce preguntas, dos minutos.' },
  },
  pt: {
    since: (pet: string, n: number): string => (n <= 1 ? `Com ${pet} desde hoje` : `Com ${pet} há ${n} ${plural(n, { one: 'dia', other: 'dias' })}`),
    stats: {
      links: (n: number): string => plural(n, { one: 'vínculo', other: 'vínculos' }),
      streak: 'dias seguidos',
      items: (n: number): string => plural(n, { one: 'item', other: 'itens' }),
    },
    vision: { title: 'Sua visão', done: 'Cinco eixos, afinados pelas suas respostas', todo: 'Doze perguntas, dois minutos' },
    wardrobe: { title: 'Guarda-roupa', sub: (n: number): string => `${n} ${plural(n, { one: 'item', other: 'itens' })}` },
    settings: { title: 'Ajustes', sub: 'Conta, alertas, modo discreto' },
    head: (name: string, age: number | undefined): string => (age === undefined ? name : `${name}, ${age} anos`),
    wardrobeNew: (n: number, fresh: number): string => `${n} ${plural(n, { one: 'item', other: 'itens' })}, ${fresh} ${plural(fresh, { one: 'novo', other: 'novos' })}`,
    visionPage: { title: 'Sua visão', retake: 'Refazer o teste', empty: 'Ainda sem visão: doze perguntas, dois minutos.' },
  },
  nl: {
    since: (pet: string, n: number): string => (n <= 1 ? `Sinds vandaag met ${pet}` : `Al ${n} ${plural(n, { one: 'dag', other: 'dagen' })} met ${pet}`),
    stats: {
      links: (n: number): string => plural(n, { one: 'band', other: 'banden' }),
      streak: 'dagen op rij',
      items: (n: number): string => plural(n, { one: 'item', other: 'items' }),
    },
    vision: { title: 'Jouw visie', done: 'Vijf assen, scherper door je antwoorden', todo: 'Twaalf vragen, twee minuten' },
    wardrobe: { title: 'Garderobe', sub: (n: number): string => `${n} ${plural(n, { one: 'item', other: 'items' })}` },
    settings: { title: 'Instellingen', sub: 'Account, meldingen, discrete modus' },
    head: (name: string, age: number | undefined): string => (age === undefined ? name : `${name}, ${age} jaar`),
    wardrobeNew: (n: number, fresh: number): string => `${n} ${plural(n, { one: 'item', other: 'items' })}, ${fresh} nieuw`,
    visionPage: { title: 'Jouw visie', retake: 'Test opnieuw doen', empty: 'Nog geen visie: twaalf vragen, twee minuten.' },
  },
});
