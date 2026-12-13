/** Chats (W-C4) : la pilule des liens et l'autocollant des bonjours à rendre. */
import { TODO } from '@blowy/content';

import { messages, plural } from './runtime';

export const chatsNuit = messages({
  fr: {
    links: (n: number): string => `${n} ${plural(n, { one: 'lien', other: 'liens' })}`,
    hellos: (n: number): string => `${n} ${plural(n, { one: 'BONJOUR À RENDRE', other: 'BONJOURS À RENDRE' })}`,
  },
  en: TODO,
  es: TODO,
  pt: TODO,
  nl: TODO,
});
