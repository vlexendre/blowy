/**
 * Partition du film d'ouverture : les scènes, leurs temps, les mots (par clé de `locales/intro.ts`), les couleurs
 * (`@blowy/tokens`), les poses et les trajectoires des minimoas. Rien ici ne dessine : `IntroFilm.tsx` traduit chaque
 * élément en composant de `@blowy/ui` (motion/film), tous calés sur une seule horloge (ms depuis le début).
 *
 * Rythme : une pulsation de 120 bpm (un temps = 500 ms) ; les coupes tombent sur les temps. Durée : 19 s, dont le
 * fondu final vers la bienvenue. Aplats plein écran : jamais plus de trois changements par seconde (testé).
 */
import { SCENE_INK, speciesHalo, themes } from '@blowy/tokens';
import type { Species } from '@blowy/domain';
import type { FilmTrack } from '@blowy/ui';

import type { intro } from '@/locales/intro';

type Texts = typeof intro;
/** Mots d'une ligne. */
export type IntroLineKey = { [K in keyof Texts]: Texts[K] extends string ? K : never }[keyof Texts];
/** Titres sur plusieurs lignes. */
export type IntroLinesKey = { [K in keyof Texts]: Texts[K] extends readonly string[] ? K : never }[keyof Texts];

/** Poses en verre utilisées par le film (corps entiers, même toile, même ligne de sol). */
export type IntroPose = 'dodo' | 'baille' | 'surpris' | 'debout' | 'coucou' | 'joie' | 'cote';

export const BEAT_MS = 500;
export const TOTAL_MS = 19_000;
/** La dernière image se fond dans l'écran Bienvenue. */
export const FADE_OUT = { from: 18_400, to: TOTAL_MS } as const;
/** « Commencer » monte (et devient touchable). */
export const BUTTON_AT = 17_600;
/** Retours haptiques : les trois claques, puis la rencontre de Nino et Suzie. */
export const HITS = [1_500, 2_500, 3_500, 16_500] as const;

const night = themes.dark.fond;
const white = themes.dark.encre;
const yellow = themes.dark.bouton;

export type SceneId = 'pret' | 'claques' | 'personne' | 'quelquun' | 'nino' | 'bande' | 'rencontre';

export interface IntroScene {
  id: SceneId;
  from: number;
  to: number;
}

export const SCENES: readonly IntroScene[] = [
  { id: 'pret', from: 0, to: 1_500 },
  { id: 'claques', from: 1_500, to: 5_000 },
  { id: 'personne', from: 5_000, to: 7_000 },
  { id: 'quelquun', from: 7_000, to: 10_500 },
  { id: 'nino', from: 10_500, to: 13_500 },
  { id: 'bande', from: 13_500, to: 16_000 },
  { id: 'rencontre', from: 16_000, to: TOTAL_MS },
];

interface CueBase {
  /** Scène où l'élément entre (il peut durer au-delà). */
  scene: SceneId;
}

export type IntroCue = CueBase &
  (
    | { kind: 'flood'; from: number; to: number; color: string }
    | {
        kind: 'glow';
        glow: 'dot' | 'halo';
        color: string;
        /** Point : diamètre en pt ; halo : fraction de la largeur de l'écran. */
        size: number;
        strength?: number;
        track: FilmTrack;
        pulse?: { from: number; to: number; every: number; amount: number };
      }
    | { kind: 'type'; text: IntroLineKey; from: number; to: number; unit: 'char' | 'word'; step: number; y: number; size?: number; exit?: number }
    | { kind: 'slam'; text: IntroLineKey; from: number; to: number; entry: 'crush' | 'swipe'; color: string; y?: number; max?: number }
    | { kind: 'ticker'; text: IntroLineKey; from: number; to: number; color: string }
    | { kind: 'lines'; text: IntroLinesKey; from: number; step: number; to: number; color: string; y: number; max: number; fit?: 'uniform' | 'poster' }
    | {
        kind: 'pet';
        species: Species;
        poses: readonly { t: number; pose: IntroPose; flip?: boolean }[];
        /** Largeur à l'échelle 1, en fraction de la largeur de l'écran. */
        size: number;
        /** `y` : ligne du sol (les pieds). */
        track: FilmTrack;
        breathe?: { from: number; to: number };
        sway?: { from: number; to: number };
        landings?: readonly number[];
        halo?: { color: string; size: number; to?: number };
      }
  );

/** Petit saut d'entrée (il rebondit deux fois en arrivant) : sol `g`, départ `t`. */
const hops = (t: number, g: number) => [
  { t, v: g },
  { t: t + 200, v: g - 0.09, ease: 'out' as const },
  { t: t + 400, v: g, ease: 'in' as const },
  { t: t + 530, v: g - 0.035, ease: 'out' as const },
  { t: t + 660, v: g, ease: 'in' as const },
];

export const CUES: readonly IntroCue[] = [
  // 1 · Nuit. Le point du lancement pulse ; « Prêt ? » s'écrit. Il revient seul à la fin de la scène 3, puis
  // grossit en halo vert (scène 4).
  {
    scene: 'pret',
    kind: 'glow',
    glow: 'dot',
    color: yellow,
    size: 16,
    track: {
      s: [
        { t: 0, v: 1 },
        { t: 6_750, v: 0.3, ease: 'hold' },
        { t: 7_000, v: 1, ease: 'spring' },
        { t: 7_250, v: 1 },
        { t: 8_000, v: 9, ease: 'in' },
      ],
      o: [
        { t: 0, v: 1 },
        { t: 1_500, v: 0, ease: 'hold' },
        { t: 6_750, v: 1, ease: 'hold' },
        { t: 7_500, v: 1 },
        { t: 8_000, v: 0 },
      ],
    },
    pulse: { from: 500, to: 1_500, every: BEAT_MS, amount: 0.45 },
  },
  { scene: 'pret', kind: 'type', text: 'ready', from: 300, to: 1_500, unit: 'char', step: 90, y: 0.43, size: 26, exit: 0 },

  // 2 · Trois claques, une par temps fort, trois entrées différentes.
  { scene: 'claques', kind: 'flood', from: 1_500, to: 2_500, color: yellow },
  { scene: 'claques', kind: 'slam', text: 'swipe', from: 1_500, to: 2_500, entry: 'crush', color: SCENE_INK },
  { scene: 'claques', kind: 'slam', text: 'like', from: 2_500, to: 3_500, entry: 'swipe', color: yellow },
  { scene: 'claques', kind: 'flood', from: 3_500, to: 5_000, color: speciesHalo.suzie },
  { scene: 'claques', kind: 'ticker', text: 'scroll', from: 3_500, to: 5_000, color: night },

  // 3 · « ET TOUJOURS PERSONNE. » mot par mot, puis tout s'éteint sauf le point.
  { scene: 'personne', kind: 'lines', text: 'still', from: 5_000, step: BEAT_MS, to: 6_750, color: white, y: 0.5, max: 150, fit: 'poster' },

  // 4 · « Et si quelqu'un cherchait pour toi ? » Le point devient un halo vert ; Nino y dort, puis s'éveille.
  { scene: 'quelquun', kind: 'type', text: 'what', from: 7_000, to: 10_350, unit: 'word', step: 130, y: 0.82 },
  {
    scene: 'quelquun',
    kind: 'glow',
    glow: 'halo',
    color: speciesHalo.nino,
    size: 1.3,
    strength: 0.62,
    track: {
      x: [
        { t: 7_250, v: 0.5 },
        { t: 16_000, v: 0.5 },
        { t: 16_500, v: 0.4, ease: 'out' },
      ],
      y: [
        { t: 7_250, v: 0.5 },
        { t: 8_100, v: 0.46 },
        { t: 10_500, v: 0.46 },
        { t: 10_900, v: 0.55, ease: 'spring' },
        { t: 13_500, v: 0.55 },
        { t: 13_900, v: 0.37, ease: 'spring' },
        { t: 16_000, v: 0.37 },
        { t: 16_500, v: 0.55 },
      ],
      s: [
        { t: 7_250, v: 0.05 },
        { t: 8_100, v: 1 },
        { t: 10_500, v: 1 },
        { t: 10_900, v: 1.25, ease: 'spring' },
        { t: 13_500, v: 1.25 },
        { t: 13_900, v: 0.8, ease: 'spring' },
        { t: 16_000, v: 0.8 },
        { t: 16_500, v: 0.55 },
      ],
      o: [
        { t: 7_250, v: 0 },
        { t: 7_450, v: 1 },
        { t: 16_300, v: 1 },
        { t: 16_700, v: 0 },
      ],
    },
    pulse: { from: 8_000, to: 16_000, every: BEAT_MS, amount: 0.05 },
  },
  // Le halo jaune de la rencontre (scène 7) : derrière les minimoas, donc posé avant eux.
  {
    scene: 'rencontre',
    kind: 'glow',
    glow: 'halo',
    color: yellow,
    size: 1.3,
    strength: 0.55,
    track: {
      y: [{ t: 16_300, v: 0.55 }],
      s: [
        { t: 16_300, v: 0.3 },
        { t: 16_650, v: 1.35, ease: 'out' },
        { t: 17_100, v: 1.1, ease: 'spring' },
      ],
      o: [
        { t: 16_300, v: 0 },
        { t: 16_500, v: 1 },
      ],
    },
    pulse: { from: 17_000, to: TOTAL_MS, every: BEAT_MS, amount: 0.04 },
  },
  {
    scene: 'quelquun',
    kind: 'pet',
    species: 'nino',
    size: 0.5,
    poses: [
      { t: 7_750, pose: 'dodo' },
      { t: 9_250, pose: 'baille' },
      { t: 9_750, pose: 'surpris' },
      { t: 10_150, pose: 'debout' },
      { t: 11_000, pose: 'coucou' },
      { t: 13_500, pose: 'joie' },
      { t: 16_000, pose: 'cote', flip: true },
      { t: 17_000, pose: 'joie' },
    ],
    track: {
      x: [
        { t: 7_750, v: 0.5 },
        { t: 16_000, v: 0.5 },
        { t: 16_500, v: 0.37, ease: 'spring' },
      ],
      y: [
        { t: 7_750, v: 0.58 },
        { t: 9_750, v: 0.58 },
        { t: 9_900, v: 0.52, ease: 'out' },
        { t: 10_050, v: 0.58, ease: 'in' },
        { t: 10_500, v: 0.58 },
        { t: 10_900, v: 0.74, ease: 'spring' },
        { t: 13_500, v: 0.74 },
        { t: 13_900, v: 0.48, ease: 'spring' },
        { t: 16_000, v: 0.48 },
        { t: 16_500, v: 0.66, ease: 'spring' },
      ],
      s: [
        { t: 7_750, v: 0.55 },
        { t: 8_200, v: 1, ease: 'plush' },
        { t: 10_500, v: 1 },
        { t: 10_900, v: 1.5, ease: 'spring' },
        { t: 13_500, v: 1.5 },
        { t: 13_900, v: 0.9, ease: 'spring' },
        { t: 16_000, v: 0.9 },
        { t: 16_500, v: 0.82, ease: 'spring' },
      ],
      o: [
        { t: 7_750, v: 0 },
        { t: 8_000, v: 1 },
      ],
    },
    breathe: { from: 7_750, to: 9_250 },
    sway: { from: 11_000, to: 13_000 },
    landings: [10_050, 16_500],
  },

  // 5 · « VOICI NINO. » claque en haut ; Nino grand salue, le halo pulse.
  { scene: 'nino', kind: 'slam', text: 'meet', from: 10_500, to: 13_500, entry: 'crush', color: yellow, y: 0.13, max: 84 },
  { scene: 'nino', kind: 'type', text: 'learns', from: 11_600, to: 13_450, unit: 'word', step: 120, y: 0.86 },

  // 6 · Suzie, Gaston et Pia entrent en rebondissant depuis les bords, chacun dans son halo.
  {
    scene: 'bande',
    kind: 'pet',
    species: 'suzie',
    size: 0.5,
    poses: [
      { t: 13_750, pose: 'debout' },
      { t: 16_000, pose: 'cote' },
      { t: 17_000, pose: 'joie' },
    ],
    track: {
      x: [
        { t: 13_750, v: -0.25 },
        { t: 14_150, v: 0.18, ease: 'out' },
        { t: 16_000, v: 0.18 },
        { t: 16_500, v: 0.63, ease: 'spring' },
      ],
      y: [...hops(13_750, 0.7), { t: 16_000, v: 0.7 }, { t: 16_500, v: 0.66, ease: 'spring' }],
      s: [
        { t: 13_750, v: 0.68 },
        { t: 16_000, v: 0.68 },
        { t: 16_500, v: 0.82, ease: 'spring' },
      ],
      r: [
        { t: 13_750, v: -24 },
        { t: 14_300, v: 0, ease: 'spring' },
      ],
      o: [
        { t: 13_749, v: 0 },
        { t: 13_750, v: 1, ease: 'hold' },
      ],
    },
    landings: [14_150, 14_410, 16_500],
    halo: { color: speciesHalo.suzie, size: 1.5, to: 16_700 },
  },
  {
    scene: 'bande',
    kind: 'pet',
    species: 'gaston',
    size: 0.5,
    poses: [{ t: 14_000, pose: 'debout' }],
    track: {
      x: [
        { t: 14_000, v: 1.25 },
        { t: 14_400, v: 0.82, ease: 'out' },
        { t: 16_000, v: 0.82 },
        { t: 16_450, v: 1.35, ease: 'in' },
      ],
      y: [...hops(14_000, 0.7)],
      s: [{ t: 14_000, v: 0.68 }],
      r: [
        { t: 14_000, v: 24 },
        { t: 14_550, v: 0, ease: 'spring' },
        { t: 16_000, v: 0 },
        { t: 16_450, v: 20 },
      ],
      o: [
        { t: 13_999, v: 0 },
        { t: 14_000, v: 1, ease: 'hold' },
      ],
    },
    landings: [14_400, 14_660],
    halo: { color: speciesHalo.gaston, size: 1.5 },
  },
  {
    scene: 'bande',
    kind: 'pet',
    species: 'pia',
    size: 0.5,
    poses: [{ t: 14_250, pose: 'debout' }],
    track: {
      y: [
        { t: 14_250, v: 1.3 },
        { t: 14_650, v: 0.74, ease: 'spring' },
        { t: 16_000, v: 0.74 },
        { t: 16_450, v: 1.35, ease: 'in' },
      ],
      s: [{ t: 14_250, v: 0.68 }],
      o: [
        { t: 14_249, v: 0 },
        { t: 14_250, v: 1, ease: 'hold' },
      ],
    },
    landings: [14_650],
    halo: { color: speciesHalo.pia, size: 1.5 },
  },
  { scene: 'bande', kind: 'type', text: 'introduces', from: 14_500, to: 15_950, unit: 'word', step: 110, y: 0.87 },

  // 7 · Nino et Suzie se rejoignent, les halos fusionnent en jaune, éclat ; le titre se compose ; « Commencer » monte.
  {
    scene: 'rencontre',
    kind: 'glow',
    glow: 'halo',
    color: white,
    size: 0.9,
    strength: 0.9,
    track: {
      y: [{ t: 16_500, v: 0.55 }],
      s: [
        { t: 16_500, v: 0.1 },
        { t: 16_900, v: 2.4, ease: 'out' },
      ],
      o: [
        { t: 16_499, v: 0 },
        { t: 16_500, v: 1, ease: 'hold' },
        { t: 16_900, v: 0 },
      ],
    },
  },
  { scene: 'rencontre', kind: 'lines', text: 'matchmaker', from: 16_750, step: 250, to: TOTAL_MS, color: white, y: 0.22, max: 78, fit: 'poster' },
];

/** Aplats plein écran de la partition (pour la règle des trois changements par seconde). */
export const FLOODS = CUES.flatMap((c) => (c.kind === 'flood' ? [{ from: c.from, to: c.to, color: c.color }] : []));

/** Les minimoas et poses du film (images à précharger avant le départ). */
export const PET_POSES_USED: readonly { species: Species; pose: IntroPose }[] = CUES.flatMap((c) =>
  c.kind === 'pet' ? c.poses.map((p) => ({ species: c.species, pose: p.pose })) : [],
);

/** Début d'un élément (pour vérifier qu'il entre bien dans sa scène). */
export function cueStart(c: IntroCue): number {
  switch (c.kind) {
    case 'glow':
      return Math.min(...[c.track.x, c.track.y, c.track.s, c.track.o].flatMap((k) => (k?.length ? [k[0]!.t] : [])), c.pulse?.from ?? Infinity);
    case 'pet':
      return c.poses[0]!.t;
    default:
      return c.from;
  }
}
