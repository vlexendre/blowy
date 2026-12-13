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
  },
  en: TODO,
  es: TODO,
  pt: TODO,
  nl: TODO,
});
