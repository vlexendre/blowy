import { LOCALES, TODO } from '@blowy/content';
import { capEm, displayEm, fitDisplaySize, floodChanges, maxChangesPerSecond } from '@blowy/ui/film-pure';
import { describe, expect, it } from 'vitest';

import { intro } from '../../locales/intro';
import { onboarding } from '../../locales/onboarding';
import { registeredMessages } from '../../locales/runtime';
import { BEAT_MS, CUES, cueStart, FLOODS, HITS, type IntroCue, SCENES, SKIP_FADE, TOTAL_MS, WELCOME } from './partition';

const dictionaries = (target: object) => registeredMessages().find((r) => r.target === target)!.source.dictionaries as unknown as Record<string, Record<string, unknown>>;
const texts = dictionaries(intro);
const welcome = (locale: string) => (dictionaries(onboarding)[locale]!.welcome as { title: { text: string }[] }).title.map((s) => s.text).join('');
const lines = (v: unknown): string[] => (Array.isArray(v) ? v : [v]) as string[];

const DISPLAY_KINDS = ['bands', 'outline', 'window', 'ticker', 'fall', 'grow'] as const;
type DisplayCue = Extract<IntroCue, { kind: (typeof DISPLAY_KINDS)[number] }>;
const displayCues = CUES.filter((c): c is DisplayCue => (DISPLAY_KINDS as readonly string[]).includes(c.kind));

describe('partition du film d’ouverture', () => {
  it('dure entre 18 et 20 s ; les scènes se suivent sans trou, dans l’ordre du déroulé', () => {
    expect(TOTAL_MS).toBeGreaterThanOrEqual(18_000);
    expect(TOTAL_MS).toBeLessThanOrEqual(20_000);
    expect(SCENES.map((s) => s.id)).toEqual(['pret', 'claques', 'personne', 'quelquun', 'nino', 'bande', 'rencontre']);
    expect(SCENES[0]!.from).toBe(0);
    expect(SCENES[SCENES.length - 1]!.to).toBe(TOTAL_MS);
    SCENES.slice(1).forEach((s, i) => expect(s.from).toBe(SCENES[i]!.to));
  });

  it('chaque élément entre dans sa scène ; scènes et chocs sur la pulsation', () => {
    for (const cue of CUES) {
      const scene = SCENES.find((s) => s.id === cue.scene)!;
      expect(cueStart(cue), `${cue.kind} de ${cue.scene}`).toBeGreaterThanOrEqual(scene.from);
      expect(cueStart(cue), `${cue.kind} de ${cue.scene}`).toBeLessThan(scene.to);
    }
    for (const s of SCENES) expect(s.from % BEAT_MS).toBe(0);
    for (const h of HITS) expect(h % BEAT_MS).toBe(0);
  });

  it('chaque scène a son idée de mise en scène (pas seulement un mot centré qui apparaît)', () => {
    const ideas: Record<string, (c: IntroCue) => boolean> = {
      pret: (c) => c.kind === 'orbit',
      claques: (c) => c.kind === 'bands' || c.kind === 'outline' || c.kind === 'window',
      personne: (c) => c.kind === 'fall',
      quelquun: (c) => c.kind === 'ripples' || c.kind === 'soft',
      nino: (c) => c.kind === 'grow',
      bande: (c) => c.kind === 'pet' && !!c.trail,
      rencontre: (c) => c.kind === 'shock',
    };
    for (const s of SCENES) expect(CUES.some((c) => c.scene === s.id && ideas[s.id]!(c)), s.id).toBe(true);
  });

  it('les trois claques : trois mots, trois entrées différentes, chacune sur son temps fort', () => {
    const claques = CUES.filter((c) => c.scene === 'claques' && (c.kind === 'bands' || c.kind === 'outline' || c.kind === 'window'));
    expect(claques.map((c) => ('text' in c ? c.text : ''))).toEqual(['swipe', 'like', 'scroll']);
    expect(claques.map((c) => c.kind)).toEqual(['bands', 'outline', 'window']);
    expect(claques.map((c) => cueStart(c))).toEqual([HITS[0], HITS[1], HITS[2]]);
  });

  it('épilepsie photosensible : jamais plus de trois changements d’aplat plein écran par seconde', () => {
    expect(maxChangesPerSecond(floodChanges(FLOODS))).toBeLessThanOrEqual(3);
  });

  it('la fin est la bienvenue : « Passer » s’efface avant la dernière image, tout est posé avant la fin, les touchers passent après', () => {
    expect(SKIP_FADE.to).toBeLessThan(TOTAL_MS);
    expect(WELCOME.done).toBeLessThan(TOTAL_MS);
    expect(WELCOME.touch).toBeGreaterThanOrEqual(SKIP_FADE.to);
    for (const e of [WELCOME.subtitle, WELCOME.primary, WELCOME.secondary, WELCOME.note, ...WELCOME.pets]) expect(e.from + e.duration).toBeLessThanOrEqual(WELCOME.done);
    // Le film ne dessine plus rien quand la bienvenue est posée : ses éléments s’effacent avant `reveal.to`.
    for (const c of CUES) if (c.kind === 'pet' || c.kind === 'glow') expect(lastOpacity(c), `${c.kind} ${c.scene}`).toBe(0);
  });

  it('chaque mot du film existe dans les cinq langues, traduit (aucun TODO), jamais vide ; le titre de fin a une ligne par temps', () => {
    const keys = new Set<string>(CUES.flatMap((c) => ('text' in c ? [c.text] : [])));
    keys.add('label');
    keys.add('skip');
    for (const locale of LOCALES) {
      const d = texts[locale]!;
      expect(d, locale).not.toBe(TODO);
      for (const key of keys) {
        expect(d[key], `${locale}.${key}`).not.toBe(TODO);
        for (const line of lines(d[key])) expect(typeof line === 'string' && line.trim().length > 0, `${locale}.${key}`).toBe(true);
      }
      expect(welcome(locale).trim().split(/\s+/).length, locale).toBe(WELCOME.titleLines.length);
    }
  });

  it('les titres en capitales sont en capitales ; la lettre où l’on plonge (O) et le point final existent dans chaque langue', () => {
    for (const locale of LOCALES) {
      for (const cue of displayCues) for (const line of lines(texts[locale]![cue.text])) expect(line, `${locale}.${cue.text}`).toBe(line.toUpperCase());
      for (const cue of CUES) {
        if (cue.kind === 'window') expect(String(texts[locale]![cue.text]), locale).toContain(cue.diveInto);
        if (cue.kind === 'grow') expect(String(texts[locale]![cue.text]), locale).toContain(cue.growLetter);
        if (cue.kind === 'fall') expect(lines(texts[locale]![cue.text]).at(-1)!.endsWith('.'), locale).toBe(true);
      }
    }
  });
});

/** Opacité d'un élément après la fin du film (piste `o`). */
function lastOpacity(c: IntroCue): number {
  const o = c.kind === 'pet' || c.kind === 'glow' ? c.track.o : undefined;
  return o?.length ? o[o.length - 1]!.v : 1;
}

describe('les mots remplissent la largeur sans déborder, dans toutes les langues', () => {
  it('du plus petit iPhone (320 pt) au plus grand (440 pt) : chaque ligne tient, et les claques restent géantes', () => {
    for (const width of [320, 390, 440]) {
      for (const locale of LOCALES) {
        for (const cue of displayCues) {
          for (const line of lines(texts[locale]![cue.text])) {
            const size = fitDisplaySize([line], { width: width * 0.9, max: cue.kind === 'fall' ? cue.max : 600, face: cue.face });
            expect(size * displayEm(line, cue.face), `${locale}.${cue.text} à ${width} pt`).toBeLessThanOrEqual(width * 0.9);
            // Une claque (version étroite) a des capitales d’au moins un septième de la largeur.
            if (cue.face === 'condensed' && cue.kind !== 'grow') expect(size * capEm('condensed'), `${locale}.${cue.text}`).toBeGreaterThanOrEqual(width / 7);
          }
        }
      }
    }
  });
});
