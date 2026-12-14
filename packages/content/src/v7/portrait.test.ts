import { PORTRAIT_ORDER, type PortraitPart, type PortraitPole } from '@blowy/domain';
import { describe, expect, it } from 'vitest';

import { portraitSentence, portraitText, portraitVague } from './portrait';

const POLES: PortraitPole[] = ['low', 'high'];
/** Toutes les combinaisons de 0 à 3 axes nets, dans l'ordre du portrait, avec leurs deux pôles. */
function combos(): PortraitPart[][] {
  const out: PortraitPart[][] = [[]];
  const rec = (start: number, acc: PortraitPart[]) => {
    for (let i = start; i < PORTRAIT_ORDER.length; i++)
      for (const pole of POLES) {
        const next = [...acc, { axis: PORTRAIT_ORDER[i]!, pole }];
        out.push(next);
        if (next.length < 3) rec(i + 1, next);
      }
  };
  rec(0, []);
  return out;
}

describe('portrait (W-A4)', () => {
  const fr = portraitText.in('fr');
  it('0 axe net : la phrase d’attente', () => {
    expect(portraitSentence(fr, [])).toBe('Je commence à peine à te connaître.');
  });
  it('1, 2, 3 axes nets : « Une vie … », fragments séparés par des virgules, un seul point final', () => {
    expect(portraitSentence(fr, [{ axis: 'ancrage', pole: 'low' }, { axis: 'foyer', pole: 'high' }, { axis: 'elan', pole: 'high' }])).toBe(
      'Une vie ancrée ici, près des tiens, avec de grands projets.',
    );
    expect(portraitSentence(fr, [{ axis: 'rythme', pole: 'low' }])).toBe('Une vie au calme.');
  });
  it('toutes les combinaisons donnent une phrase propre, dans les cinq langues', () => {
    const all = combos();
    expect(all.length).toBe(1 + 10 + 40 + 80);
    for (const locale of ['fr', 'en', 'es', 'pt', 'nl'] as const) {
      const t = portraitText.in(locale);
      for (const parts of all) {
        const s = portraitSentence(t, parts);
        expect(s).toMatch(/^\p{Lu}/u);
        expect(s.endsWith('.')).toBe(true);
        expect(s).not.toMatch(/,,|\s,|\.\.|\s{2}/);
        if (parts.length > 0) expect(s.startsWith(`${t.head} `)).toBe(true);
      }
    }
  });
  it('la carte « Encore flou » : les axes non nets, rien quand tout est net', () => {
    expect(portraitVague(fr, ['ancrage', 'cap'])?.text).toBe('rester ici ou partir, improviser ou prévoir. Ça se précise avec tes réponses du jour.');
    expect(portraitVague(fr, [])).toBeNull();
  });
});
