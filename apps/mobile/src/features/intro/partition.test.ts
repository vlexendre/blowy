import { LOCALES, TODO } from '@blowy/content';
import { displayEm, fitDisplaySize, floodChanges, maxChangesPerSecond } from '@blowy/ui/film-pure';
import { describe, expect, it } from 'vitest';

import { intro } from '../../locales/intro';
import { registeredMessages } from '../../locales/runtime';
import { BEAT_MS, BUTTON_AT, CUES, cueStart, FADE_OUT, FLOODS, HITS, SCENES, TOTAL_MS } from './partition';

const source = registeredMessages().find((r) => r.target === intro)!.source;
const dictionaries = source.dictionaries as unknown as Record<string, Record<string, unknown>>;

describe('partition du film d’ouverture', () => {
  it('dure entre 18 et 20 s ; les scènes se suivent sans trou, dans l’ordre du déroulé', () => {
    expect(TOTAL_MS).toBeGreaterThanOrEqual(18_000);
    expect(TOTAL_MS).toBeLessThanOrEqual(20_000);
    expect(SCENES.map((s) => s.id)).toEqual(['pret', 'claques', 'personne', 'quelquun', 'nino', 'bande', 'rencontre']);
    expect(SCENES[0]!.from).toBe(0);
    expect(SCENES[SCENES.length - 1]!.to).toBe(TOTAL_MS);
    SCENES.slice(1).forEach((s, i) => expect(s.from).toBe(SCENES[i]!.to));
    expect(FADE_OUT.to).toBe(TOTAL_MS);
    expect(BUTTON_AT).toBeLessThan(FADE_OUT.from);
  });

  it('chaque élément entre dans sa scène ; les coupes et les claques tombent sur la pulsation', () => {
    for (const cue of CUES) {
      const scene = SCENES.find((s) => s.id === cue.scene)!;
      const start = cueStart(cue);
      expect(start, `${cue.kind} de ${cue.scene}`).toBeGreaterThanOrEqual(scene.from);
      expect(start, `${cue.kind} de ${cue.scene}`).toBeLessThan(scene.to);
    }
    for (const s of SCENES) expect(s.from % BEAT_MS).toBe(0);
    for (const h of HITS) expect(h % BEAT_MS).toBe(0);
    for (const f of FLOODS) expect([f.from % BEAT_MS, f.to % BEAT_MS]).toEqual([0, 0]);
  });

  it('les trois claques : trois mots, trois entrées différentes, sur trois temps forts', () => {
    const claques = CUES.filter((c) => c.scene === 'claques' && (c.kind === 'slam' || c.kind === 'ticker'));
    expect(claques.map((c) => ('text' in c ? c.text : ''))).toEqual(['swipe', 'like', 'scroll']);
    expect(claques.map((c) => (c.kind === 'slam' ? c.entry : c.kind))).toEqual(['crush', 'swipe', 'ticker']);
  });

  it('épilepsie photosensible : jamais plus de trois changements d’aplat plein écran par seconde', () => {
    expect(maxChangesPerSecond(floodChanges(FLOODS))).toBeLessThanOrEqual(3);
    for (const s of SCENES) {
      const inside = floodChanges(FLOODS.filter((f) => f.from >= s.from && f.from < s.to));
      expect(maxChangesPerSecond(inside), s.id).toBeLessThanOrEqual(3);
    }
  });

  it('chaque mot du film existe dans les cinq langues, traduit (aucun TODO), jamais vide', () => {
    const keys = new Set(CUES.flatMap((c) => ('text' in c ? [c.text] : [])));
    keys.add('label');
    keys.add('skip');
    for (const locale of LOCALES) {
      const d = dictionaries[locale]!;
      expect(d, locale).not.toBe(TODO);
      for (const key of keys) {
        const v = d[key];
        expect(v, `${locale}.${key}`).not.toBe(TODO);
        const lines = Array.isArray(v) ? v : [v];
        expect(lines.length, `${locale}.${key}`).toBeGreaterThan(0);
        expect(lines.length, `${locale}.${key}`).toBeLessThanOrEqual(4);
        for (const line of lines) expect(typeof line === 'string' && line.trim().length > 0, `${locale}.${key}`).toBe(true);
      }
    }
  });

  it('les titres en capitales sont écrits en capitales, dans chaque langue', () => {
    const display = new Set(CUES.flatMap((c) => (c.kind === 'slam' || c.kind === 'ticker' || c.kind === 'lines' ? [c.text] : [])));
    for (const locale of LOCALES) {
      for (const key of display) {
        const v = dictionaries[locale]![key];
        for (const line of Array.isArray(v) ? v : [v]) expect(line, `${locale}.${key}`).toBe(String(line).toUpperCase());
      }
    }
  });
});

describe('les mots remplissent la largeur sans déborder, dans toutes les langues', () => {
  it('du plus petit iPhone (320 pt) au plus grand (440 pt) : le mot tient et reste énorme', () => {
    const display = CUES.flatMap((c) => (c.kind === 'slam' || c.kind === 'ticker' || c.kind === 'lines' ? [c] : []));
    for (const width of [320, 390, 440]) {
      for (const locale of LOCALES) {
        for (const cue of display) {
          const v = dictionaries[locale]![cue.text];
          const lines = (Array.isArray(v) ? v : [v]) as string[];
          const fill = cue.kind === 'lines' ? 0.86 : 0.9;
          const max = cue.kind === 'slam' ? (cue.max ?? 220) : cue.kind === 'ticker' ? 200 : cue.max;
          const poster = cue.kind === 'lines' && cue.fit === 'poster';
          const size = fitDisplaySize(lines, { width: width * fill, max });
          for (const line of lines) {
            const own = poster ? fitDisplaySize([line], { width: width * fill, max }) : size;
            expect(own * displayEm(line), `${locale}.${cue.text} à ${width} pt`).toBeLessThanOrEqual(width * fill);
          }
          // Plein écran : une claque fait au moins un septième de la largeur en hauteur de corps.
          if (cue.kind !== 'lines') expect(size, `${locale}.${cue.text}`).toBeGreaterThanOrEqual(cue.kind === 'slam' && cue.max && cue.max < 100 ? 30 : width / 7);
        }
      }
    }
  });
});
