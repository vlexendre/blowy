/**
 * Partition du film d'ouverture : les scènes, leurs temps, les mots (par clé de `locales/intro.ts`), les caractères,
 * les couleurs (`@blowy/tokens`), les poses et trajectoires des minimoas, et l'entrée de la bienvenue qui le termine.
 * Rien ici ne dessine : `IntroFilm.tsx` traduit chaque élément en composant Skia de `@blowy/ui/film-skia`, tous calés
 * sur une seule horloge (ms depuis le début).
 *
 * Rythme : 120 bpm (un temps = 500 ms) ; les chocs tombent sur les temps. Durée : 19 s. La dernière scène ne dessine
 * pas la bienvenue : elle compose le vrai écran Bienvenue, posé sous le film (`WELCOME`), qui reste seul à la fin.
 *
 * Une idée par scène :
 * 1. « On y va ? » tourne autour du point jaune, puis s'enroule dans le point.
 * 2. Trois claques : l'aplat jaune jaillit du point en goutte liquide, « SWIPER. » arrive en bandes décalées qui se
 *    recalent sur le temps ; « LIKER. » géant et étroit traverse l'écran lettre par lettre en contour, puis se remplit ;
 *    « SCROLLER. » sert de fenêtre sur le rose, on plonge dans son O, et la colonne d'affiche défile. Grain et
 *    aberration chromatique sur les chocs.
 * 3. « ET TOUJOURS PERSONNE. » : les lettres tombent, rebondissent et s'empilent, puis s'éteignent une à une ; le
 *    point final reste, devient jaune et glisse au centre : c'est le point du film.
 * 4. Une phrase douce (Open Runde) sort du flou ; le point lance des ondes et devient un halo vert ; Nino y dort, s'éveille.
 * 5. « VOICI NINO. » claque en haut ; le O de NINO se détache, grandit en anneau et devient le halo d'où Nino surgit.
 * 6. Suzie, Gaston et Pia entrent en rebondissant, avec traînées, ombre portée de leur couleur et halo.
 * 7. Nino et Suzie se rejoignent : onde de choc, les halos fusionnent en jaune ; puis le vrai écran Bienvenue se
 *    compose (trio, titre ligne à ligne, phrase, bouton, lien, mention) et le film se retire sans qu'un pixel change.
 */
import { filmFont, SCENE_INK, speciesHalo, themes } from '@blowy/tokens';
import type { Species } from '@blowy/domain';
import type { FilmTrack } from '@blowy/ui/film-pure';

import type { intro } from '@/locales/intro';

type Texts = typeof intro;
/** Mots d'une ligne. */
export type IntroLineKey = { [K in keyof Texts]: Texts[K] extends string ? K : never }[keyof Texts];
/** Titres sur plusieurs lignes. */
export type IntroLinesKey = { [K in keyof Texts]: Texts[K] extends readonly string[] ? K : never }[keyof Texts];
/** Caractères du film (`filmFont` de `@blowy/tokens`). */
export type IntroFace = keyof typeof filmFont;

/** Poses en verre utilisées par le film (corps entiers, même toile, même ligne de sol). */
export type IntroPose = 'dodo' | 'baille' | 'surpris' | 'debout' | 'coucou' | 'joie' | 'cote';

export const BEAT_MS = 500;
export const TOTAL_MS = 19_000;
/** Retours haptiques : les trois claques, puis la rencontre de Nino et Suzie. */
export const HITS = [1_500, 2_500, 3_500, 16_500] as const;
/** « Passer » s'efface avant la dernière image (qui doit être la bienvenue, rien d'autre). */
export const SKIP_FADE = { from: 18_300, to: 18_500 } as const;

const night = themes.dark.fond;
const white = themes.dark.encre;
const yellow = themes.dark.bouton;

/**
 * Entrée du vrai écran Bienvenue (sous le film) : instants et durées de chaque élément. Le fond du film s'efface à
 * `reveal` ; les touchers passent à la bienvenue à `touch` ; tout est posé à `done`.
 */
export const WELCOME = {
  reveal: { from: 16_700, to: 17_100 },
  /** Le halo de la bienvenue s'allume dans l'éclat de la rencontre : l'éclat devient ce halo. */
  halo: { from: 16_650, duration: 550 },
  /** Nino sort de la lumière vers sa place, Suzie et Pia viennent se ranger à ses côtés, sans temps mort. */
  pets: [
    { from: 16_650, duration: 650 },
    { from: 16_750, duration: 650 },
    { from: 16_850, duration: 650 },
  ],
  /**
   * D'où ils partent (décalage en pt depuis leur place, à progression 0) : du cœur de l'éclat, au centre de l'écran,
   * sous le trio. Une approximation de trajectoire seulement : leur place finale reste celle de la bienvenue.
   */
  petsFrom: [
    { x: 0, y: 175 },
    { x: 139, y: 119 },
    { x: -139, y: 125 },
  ],
  /** Une ligne du titre par instant (TON / ENTREMETTEUR / SOCIAL). */
  titleLines: [17_250, 17_500, 17_750],
  subtitle: { from: 17_950, duration: 350 },
  primary: { from: 18_100, duration: 550 },
  secondary: { from: 18_300, duration: 300 },
  note: { from: 18_300, duration: 300 },
  touch: 18_500,
  done: 18_800,
} as const;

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
    | { kind: 'flood'; from: number; to: number; color: string; entry: 'cut' | 'liquid'; duration?: number }
    | { kind: 'grain'; from: number; to: number; amount: number }
    | { kind: 'glow'; glow: 'dot' | 'halo' | 'ring'; color: string; size: number; strength?: number; track: FilmTrack; pulse?: { from: number; to: number; every: number; amount: number } }
    | { kind: 'ripples'; at: readonly number[]; color: string; reach: number }
    | { kind: 'shock'; at: number; color: string; y: number }
    | { kind: 'orbit'; text: IntroLineKey; from: number; step: number; collapse: number; to: number; radius: number; size: number }
    | { kind: 'bands'; text: IntroLineKey; face: IntroFace; from: number; to: number; snapAt: number; color: string; onLight: boolean }
    | { kind: 'outline'; text: IntroLineKey; face: IntroFace; from: number; to: number; fillAt: number; color: string; tall: number }
    | { kind: 'window'; text: IntroLineKey; face: IntroFace; from: number; fullAt: number; color: string; diveInto: string }
    | { kind: 'ticker'; text: IntroLineKey; face: IntroFace; from: number; to: number; color: string }
    | {
        kind: 'fall';
        text: IntroLinesKey;
        face: IntroFace;
        from: number;
        step: number;
        to: number;
        color: string;
        max: number;
        extinguish: { from: number; step: number };
        keep: { color: string; at: number; duration: number; size: number };
      }
    | { kind: 'soft'; text: IntroLineKey; from: number; to: number; step: number; y: number; size: number }
    | { kind: 'grow'; text: IntroLineKey; face: IntroFace; from: number; to: number; color: string; y: number; growLetter: string; grow: { at: number; arrive: number; back: number; home: number; x: number; y: number; r: number } }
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
        shadow: string;
        glints?: readonly number[];
        trail?: boolean;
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

/** Centre de l'éclat de la rencontre (fraction de la hauteur) : là où s'allume le halo de la bienvenue. */
const MEET_Y = 0.545;

/** Les minimoas du film entrent dans l'éclat (vers son cœur) ; le trio de la bienvenue en sort aussitôt. */
const ABSORB = { from: 16_600, to: 16_850 } as const;
const absorb = (s: number) => [
  { t: ABSORB.from, v: s },
  { t: ABSORB.to, v: 0.05, ease: 'in' as const },
];

export const CUES: readonly IntroCue[] = [
  // 1 · Nuit. Le point du lancement (l'image de l'écran de lancement) pulse ; « Prêt ? » tourne autour, puis y
  // disparaît. Le point revient à la fin de la scène 3 (le point final de « PERSONNE. »), puis grossit en halo vert.
  {
    scene: 'pret',
    kind: 'glow',
    glow: 'dot',
    color: yellow,
    size: 16,
    track: {
      s: [
        { t: 0, v: 1 },
        { t: 7_250, v: 1 },
        { t: 8_000, v: 9, ease: 'in' },
      ],
      o: [
        { t: 0, v: 1 },
        { t: 1_500, v: 0, ease: 'hold' },
        { t: 6_900, v: 1, ease: 'hold' },
        { t: 7_500, v: 1 },
        { t: 8_000, v: 0 },
      ],
    },
    pulse: { from: 500, to: 1_500, every: BEAT_MS, amount: 0.45 },
  },
  { scene: 'pret', kind: 'orbit', text: 'ready', from: 250, step: 110, collapse: 1_150, to: 1_500, radius: 92, size: 46 },

  // 2 · Trois claques, trois idées.
  { scene: 'claques', kind: 'flood', from: 1_500, to: 2_500, color: yellow, entry: 'liquid', duration: 280 },
  { scene: 'claques', kind: 'bands', text: 'swipe', face: 'condensed', from: 1_500, to: 2_500, snapAt: 1_750, color: SCENE_INK, onLight: true },
  { scene: 'claques', kind: 'outline', text: 'like', face: 'condensed', from: 2_500, to: 3_500, fillAt: 3_000, color: yellow, tall: 0.42 },
  { scene: 'claques', kind: 'window', text: 'scroll', face: 'condensed', from: 3_500, fullAt: 3_800, color: speciesHalo.suzie, diveInto: 'O' },
  { scene: 'claques', kind: 'flood', from: 3_800, to: 5_000, color: speciesHalo.suzie, entry: 'cut' },
  { scene: 'claques', kind: 'ticker', text: 'scroll', face: 'condensed', from: 3_800, to: 5_000, color: night },
  { scene: 'claques', kind: 'grain', from: 1_500, to: 5_000, amount: 0.16 },

  // 3 · Les lettres tombent et s'empilent, puis s'éteignent ; le point final devient le point jaune.
  {
    scene: 'personne',
    kind: 'fall',
    text: 'still',
    face: 'display',
    from: 5_000,
    step: BEAT_MS,
    to: 7_000,
    color: white,
    max: 150,
    extinguish: { from: 6_150, step: 40 },
    keep: { color: yellow, at: 6_450, duration: 450, size: 16 },
  },

  // 4 · Phrase douce ; ondes, halo vert ; Nino dort, bâille, sursaute, se lève.
  { scene: 'quelquun', kind: 'ripples', at: [7_000, 7_500], color: yellow, reach: 0.75 },
  { scene: 'quelquun', kind: 'soft', text: 'what', from: 7_100, to: 10_350, step: 140, y: 0.8, size: 36 },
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
        { t: 11_050, v: 0.52, ease: 'hold' },
        { t: 13_500, v: 0.52 },
        { t: 13_900, v: 0.37, ease: 'spring' },
        { t: 16_000, v: 0.37 },
        { t: 16_500, v: 0.55 },
      ],
      s: [
        { t: 7_250, v: 0.05 },
        { t: 8_100, v: 1 },
        { t: 11_050, v: 0.5, ease: 'hold' },
        { t: 11_500, v: 1.25, ease: 'spring' },
        { t: 13_500, v: 1.25 },
        { t: 13_900, v: 0.8, ease: 'spring' },
        { t: 16_000, v: 0.8 },
        { t: 16_500, v: 0.55 },
      ],
      o: [
        { t: 7_250, v: 0 },
        { t: 7_450, v: 1 },
        { t: 10_500, v: 0, ease: 'hold' },
        { t: 11_050, v: 1, ease: 'hold' },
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
      y: [{ t: 16_300, v: MEET_Y }],
      s: [
        { t: 16_300, v: 0.3 },
        { t: 16_650, v: 1.35, ease: 'out' },
        { t: 17_100, v: 1.1, ease: 'spring' },
      ],
      // L'éclat ne s'éteint qu'une fois le halo de la bienvenue allumé à sa place : jamais de noir.
      o: [
        { t: 16_300, v: 0 },
        { t: 16_500, v: 1 },
        { t: 17_100, v: 1 },
        { t: 17_500, v: 0 },
      ],
    },
    pulse: { from: 16_500, to: 17_500, every: BEAT_MS, amount: 0.04 },
  },
  {
    scene: 'quelquun',
    kind: 'pet',
    species: 'nino',
    size: 0.5,
    shadow: speciesHalo.nino,
    glints: [10_200, 12_100, 15_000],
    poses: [
      { t: 7_750, pose: 'dodo' },
      { t: 9_250, pose: 'baille' },
      { t: 9_750, pose: 'surpris' },
      { t: 10_150, pose: 'debout' },
      { t: 11_000, pose: 'coucou' },
      { t: 13_500, pose: 'joie' },
      { t: 16_000, pose: 'cote', flip: true },
      { t: 16_600, pose: 'joie' },
    ],
    track: {
      x: [
        { t: 7_750, v: 0.5 },
        { t: 16_000, v: 0.5 },
        { t: 16_500, v: 0.37, ease: 'spring' },
        { t: ABSORB.from, v: 0.37 },
        { t: ABSORB.to, v: 0.5, ease: 'in' },
      ],
      y: [
        { t: 7_750, v: 0.58 },
        { t: 9_750, v: 0.58 },
        { t: 9_900, v: 0.52, ease: 'out' },
        { t: 10_050, v: 0.58, ease: 'in' },
        { t: 11_000, v: 0.74, ease: 'hold' },
        { t: 13_500, v: 0.74 },
        { t: 13_900, v: 0.48, ease: 'spring' },
        { t: 16_000, v: 0.48 },
        { t: 16_500, v: 0.66, ease: 'spring' },
        { t: ABSORB.from, v: 0.66 },
        { t: ABSORB.to, v: 0.6, ease: 'in' },
      ],
      s: [
        { t: 7_750, v: 0.55 },
        { t: 8_200, v: 1, ease: 'plush' },
        { t: 11_000, v: 0.2, ease: 'hold' },
        { t: 11_450, v: 1.5, ease: 'spring' },
        { t: 13_500, v: 1.5 },
        { t: 13_900, v: 0.9, ease: 'spring' },
        { t: 16_000, v: 0.9 },
        { t: 16_500, v: 0.82, ease: 'spring' },
        ...absorb(0.82),
      ],
      o: [
        { t: 7_750, v: 0 },
        { t: 8_000, v: 1 },
        { t: 10_500, v: 0, ease: 'hold' },
        { t: 11_000, v: 1, ease: 'hold' },
        { t: ABSORB.from, v: 1 },
        { t: ABSORB.to, v: 0 },
      ],
      r: [
        { t: ABSORB.from, v: 0 },
        { t: ABSORB.to, v: -40, ease: 'in' },
      ],
    },
    breathe: { from: 7_750, to: 9_250 },
    sway: { from: 11_000, to: 13_000 },
    landings: [10_050, 16_500],
  },

  // 5 · « VOICI NINO. » ; le O de NINO devient l'anneau, puis le halo, d'où Nino surgit en saluant.
  {
    scene: 'nino',
    kind: 'grow',
    text: 'meet',
    face: 'condensed',
    from: 10_500,
    to: 13_500,
    color: yellow,
    y: 0.13,
    growLetter: 'O',
    grow: { at: 10_750, arrive: 11_050, back: 12_200, home: 12_500, x: 0.5, y: 0.52, r: 0.3 },
  },
  { scene: 'nino', kind: 'soft', text: 'learns', from: 11_700, to: 13_450, step: 120, y: 0.88, size: 32 },

  // 6 · La bande arrive en rebondissant depuis les bords.
  {
    scene: 'bande',
    kind: 'pet',
    species: 'suzie',
    size: 0.5,
    shadow: speciesHalo.suzie,
    trail: true,
    glints: [15_300],
    poses: [
      { t: 13_750, pose: 'debout' },
      { t: 16_000, pose: 'cote' },
      { t: 16_600, pose: 'joie' },
    ],
    track: {
      x: [
        { t: 13_750, v: -0.25 },
        { t: 14_150, v: 0.18, ease: 'out' },
        { t: 16_000, v: 0.18 },
        { t: 16_500, v: 0.63, ease: 'spring' },
        { t: ABSORB.from, v: 0.63 },
        { t: ABSORB.to, v: 0.5, ease: 'in' },
      ],
      y: [...hops(13_750, 0.7), { t: 16_000, v: 0.7 }, { t: 16_500, v: 0.66, ease: 'spring' }, { t: ABSORB.from, v: 0.66 }, { t: ABSORB.to, v: 0.6, ease: 'in' }],
      s: [
        { t: 13_750, v: 0.68 },
        { t: 16_000, v: 0.68 },
        { t: 16_500, v: 0.82, ease: 'spring' },
        ...absorb(0.82),
      ],
      r: [
        { t: 13_750, v: -24 },
        { t: 14_300, v: 0, ease: 'spring' },
        { t: ABSORB.from, v: 0 },
        { t: ABSORB.to, v: 40, ease: 'in' },
      ],
      o: [
        { t: 13_749, v: 0 },
        { t: 13_750, v: 1, ease: 'hold' },
        { t: ABSORB.from, v: 1 },
        { t: ABSORB.to, v: 0 },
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
    shadow: speciesHalo.gaston,
    trail: true,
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
        { t: 16_450, v: 1 },
        { t: 16_460, v: 0 },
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
    shadow: speciesHalo.pia,
    trail: true,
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
        { t: 16_450, v: 1 },
        { t: 16_460, v: 0 },
      ],
    },
    landings: [14_650],
    halo: { color: speciesHalo.pia, size: 1.5 },
  },
  { scene: 'bande', kind: 'soft', text: 'introduces', from: 14_500, to: 15_950, step: 110, y: 0.88, size: 32 },

  // 7 · La rencontre : onde de choc et éclat ; la suite est la bienvenue elle-même (`WELCOME`).
  { scene: 'rencontre', kind: 'shock', at: 16_500, color: yellow, y: MEET_Y },
];

/** Aplats plein écran de la partition (règle des trois changements par seconde) : aplats et mot-fenêtre. */
export const FLOODS = CUES.flatMap((c) =>
  c.kind === 'flood' ? [{ from: c.from, to: c.to, color: c.color }] : c.kind === 'window' ? [{ from: c.from, to: c.fullAt, color: c.color }] : [],
);

/** Les minimoas et poses du film (images à charger avant le départ). */
export const PET_POSES_USED: readonly { species: Species; pose: IntroPose }[] = [
  ...new Map(CUES.flatMap((c) => (c.kind === 'pet' ? c.poses.map((p) => [`${c.species}_${p.pose}`, { species: c.species, pose: p.pose }] as const) : [])))
    .values(),
];

/** Clé d'image d'une pose (dans les images chargées du film). */
export const poseKey = (species: Species, pose: IntroPose): string => `${species}_${pose}`;

/** Début d'un élément (pour vérifier qu'il entre bien dans sa scène). */
export function cueStart(c: IntroCue): number {
  switch (c.kind) {
    case 'glow':
      return Math.min(...[c.track.x, c.track.y, c.track.s, c.track.o].flatMap((k) => (k?.length ? [k[0]!.t] : [])), c.pulse?.from ?? Infinity);
    case 'pet':
      return c.poses[0]!.t;
    case 'ripples':
      return Math.min(...c.at);
    case 'shock':
      return c.at;
    default:
      return c.from;
  }
}
