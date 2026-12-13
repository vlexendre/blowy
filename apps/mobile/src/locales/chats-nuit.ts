/** Chats (W-C4) : la pilule des liens et l'autocollant des bonjours à rendre. */
import { TODO } from '@blowy/content';

import { messages, plural } from './runtime';

export const chatsNuit = messages({
  fr: {
    links: (n: number): string => `${n} ${plural(n, { one: 'lien', other: 'liens' })}`,
    hellos: (n: number): string => `${n} ${plural(n, { one: 'BONJOUR À RENDRE', other: 'BONJOURS À RENDRE' })}`,
  },
  en: {
    links: (n: number): string => `${n} ${plural(n, { one: 'link', other: 'links' })}`,
    hellos: (n: number): string => `${n} ${plural(n, { one: 'HELLO TO ANSWER', other: "HELLOS TO ANSWER" })}`,
  },
  es: {
    links: (n: number): string => `${n} ${plural(n, { one: 'vínculo', other: 'vínculos' })}`,
    hellos: (n: number): string => `${n} ${plural(n, { one: 'HOLA POR DEVOLVER', other: "HOLAS POR DEVOLVER" })}`,
  },
  pt: {
    links: (n: number): string => `${n} ${plural(n, { one: 'vínculo', other: 'vínculos' })}`,
    hellos: (n: number): string => `${n} ${plural(n, { one: 'OI PARA RESPONDER', other: "OIS PARA RESPONDER" })}`,
  },
  nl: {
    links: (n: number): string => `${n} ${plural(n, { one: 'band', other: 'banden' })}`,
    hellos: (n: number): string => `${n} ${plural(n, { one: 'HALLO TE BEANTWOORDEN', other: "HALLO'S TE BEANTWOORDEN" })}`,
  },
});
