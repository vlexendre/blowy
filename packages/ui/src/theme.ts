/**
 * Thème de l'app (« la nuit qui brille », charte du 13 décembre 2026) : jetons de @blowy/tokens, un seul thème de
 * nuit (`ThemeProvider`, `useTheme` ; les modes `light` et `dark` donnent les mêmes valeurs). Toute couleur de
 * packages/ui vient d'ici : aucun hexadécimal ailleurs.
 *
 * Les objets exportés (`color`, `veil`, `extra`, `gradient`, `onGradient`, `shadow`, `toggle`…) sont « vivants » : ils
 * donnent toujours les valeurs du mode courant, et les feuilles de style écrites avec `themed(() => ({ … }))` sont
 * recalculées une fois par mode. `ThemeProvider` règle le mode avant de rendre ses enfants et les remonte quand il
 * change (comme la langue), si bien qu'une couleur lue au rendu est toujours celle du mode.
 * Les clés V6 (`color.night`, `color.white`, `color.accent`…) gardent leur nom le temps de migrer, mais pointent vers
 * les rôles du thème : `night` = fond, `panel` = carte, `card` = surface, `white` = encre, `mute` = texte secondaire,
 * `accent` = bouton principal (jaune), `dark` = texte du bouton principal. Une seule couleur d'interface : le jaune.
 */
import {
  type GradientName as TokenGradientName,
  gradient as tokenGradient,
  radius,
  SCENE_INK,
  type Scheme,
  space,
  speciesColor,
  speciesHalo,
  speciesGradient,
  type ThemeTokens,
  themes,
  type,
  inner,
} from '@blowy/tokens';
import { StyleSheet } from 'react-native';
import type { PlaceKind } from '@blowy/domain';

export { inner, radius, SCENE_INK, space, speciesColor, speciesGradient, speciesHalo, themes, type };
export type { Scheme, ThemeTokens };
export type GradientName = TokenGradientName;

let current: Scheme = 'dark';

/** Mode courant (réglé par `ThemeProvider`). */
export const currentScheme = (): Scheme => current;
/** Règle le mode courant. Réservé à `ThemeProvider` (et aux tests). */
export function setScheme(next: Scheme): void {
  current = next;
}

/**
 * Objet « vivant » : chaque lecture donne la valeur du mode courant ; `build` n'est appelé qu'une fois par mode.
 * Les valeurs rendues sont des objets ordinaires (un tableau de couleurs reste un tableau).
 */
export function live<T extends object>(build: (t: ThemeTokens) => T): T {
  const cache: Partial<Record<Scheme, T>> = {};
  const now = (): T => (cache[current] ??= build(themes[current]));
  return new Proxy({} as T, {
    get: (_, key) => Reflect.get(now(), key),
    has: (_, key) => Reflect.has(now(), key),
    ownKeys: () => Reflect.ownKeys(now()),
    getOwnPropertyDescriptor: (_, key) => {
      const d = Reflect.getOwnPropertyDescriptor(now(), key);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}

/** `StyleSheet.create` qui suit le mode : `const styles = themed(() => ({ root: { backgroundColor: color.panel } }))`. */
type StyleInput = Parameters<typeof StyleSheet.create>[0];
export function themed<S extends StyleInput>(factory: () => S & StyleInput): Readonly<S> {
  return live(() => StyleSheet.create<S>(factory()));
}

/** Jetons sémantiques du mode courant (hors composant ; dans un composant, `useTheme()`). */
export const theme: ThemeTokens = live((t) => t);

/** `#RRGGBB` + opacité → `rgba()`. */
export function alpha(hex: string, a: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m?.[1]) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const PURE_WHITE = '#FFFFFF';

/** Anciennes clés V6, remappées sur les rôles du thème (voir l'en-tête). */
export const color = live((t) => ({
  night: t.fond,
  panel: t.carte,
  card: t.surface,
  line: t.filet,
  mute: t.texte2,
  white: t.encre,
  dark: t.boutonTexte,
  accent: t.bouton,
  accentSoft: t.accent,
  /** Accent du thème : liens, sélection, focus (le jaune). */
  link: t.accent,
  /** Blanc pur (texte sur une photo, pastille) : rare. */
  pure: PURE_WHITE,
  /** Encre des scènes des minimoas, la même dans les deux modes. */
  scene: SCENE_INK,
  silver: '#D9D6E8',
  bronze: '#E8A15C',
  coral: '#FF5A3C',
  rose: '#FF8FC6',
  orange: '#FF9A3D',
  /** Plus de vert anis dans l'interface : l'ancienne clé donne l'accent jaune. */
  lime: t.accent,
  sky: '#5CE1FF',
  heart: '#FF3D6E',
  danger: t.danger,
  ok: t.ok,
}));

/** Interrupteur : encre allumé (blanc en sombre), piste éteinte claire cerclée, pastille. */
export const toggle = live((t) => ({ on: t.interrupteur.on, off: t.interrupteur.off, edge: t.interrupteur.bord, knob: t.interrupteur.pastille, knobOn: t.interrupteur.pastilleOn }));

/**
 * Dégradés des panneaux (« un héros par écran ») : plus aucun panneau de couleur. Les anciennes scènes des minimoas
 * (`coral`, `rose`, `orange`, `lavande`) deviennent la nuit, avec le halo de leur minimoa (`sceneHalo`, posé par
 * `Panel`) ; les anciens panneaux d'interface (`accent`, `violet`, `wine`) deviennent des cartes, `night` le fond.
 */
export const gradient = live((t) => ({
  accent: [t.carte, t.carte] as const,
  orange: [t.fond, t.fond] as const,
  coral: [t.fond, t.fond] as const,
  violet: [t.carte, t.carte] as const,
  rose: [t.fond, t.fond] as const,
  wine: [t.carte, t.carte] as const,
  night: [t.fond, t.fond] as const,
  lavande: [t.fond, t.fond] as const,
})) as Record<GradientName, readonly [string, string]>;

/** Halo de chaque ancienne scène : la couleur du minimoa dont c'était la scène (`speciesGradient`). */
export const sceneHalo: Partial<Record<GradientName, string>> = {
  coral: speciesHalo.nino,
  rose: speciesHalo.suzie,
  orange: speciesHalo.gaston,
  lavande: speciesHalo.pia,
};

/** Couleur d'encre sur chaque panneau : le blanc de la nuit partout. */
export const onGradient: Record<GradientName, string> = live((t) => ({
  accent: t.encre,
  orange: t.encre,
  coral: t.encre,
  violet: t.encre,
  rose: t.encre,
  wine: t.encre,
  night: t.encre,
  lavande: t.encre,
}));

const map = {
  light: {
    ground: '#EFE8DD',
    block: '#F8F4ED',
    street: '#FFFFFF',
    avenue: '#FFFFFF',
    lane: '#FBF8F3',
    park: '#DDE8D3',
    tree: '#C8DCBB',
    water: '#D3E2EE',
    waterLine: '#BCD2E4',
    label: '#8F867C',
    waterLabel: '#5F7F9E',
  },
  dark: {
    ground: '#140A1B',
    block: '#1B0F24',
    street: '#2A1A36',
    avenue: '#33223F',
    lane: '#221530',
    park: '#17261A',
    tree: '#1C3022',
    water: '#101B33',
    waterLine: '#1A2945',
    label: '#8E7DA0',
    waterLabel: '#6C84AC',
  },
} as const;

/** Jetons absents de @blowy/tokens (à remonter si l'app ou le site en ont besoin). */
export const extra = live((t) => {
  const isDark = t.scheme === 'dark';
  return {
    heart: '#FF3D6E',
    sky: '#5CE1FF',
    /** Aperçu du dernier message dans la liste des chats. */
    preview: t.texte2,
    roseLight: ['#FF8FC6', '#FFC4DF'] as const,
    /** Contour d'un bouton radio éteint. */
    radioOff: isDark ? '#5A4868' : '#C9BFB1',
    /** Trait des contours à remplir (segments à venir, places libres, radios) : 3,5:1 sur la carte. */
    trait: isDark ? '#8E7DA0' : '#8A8294',
    /** Fond plein écran d'un lien endormi : calme, jamais de rouge (ADA-2027 item 27). */
    sleep: (isDark ? ['#140A1B', '#22142D'] : ['#EDE7DE', '#E2DACD']) as readonly [string, string],
    sleepDisc: t.surface,
    sleepInk: t.encre,
    coralSoft: '#FF8F6B',
    /** Plan stylisé du quartier. */
    map: map[t.scheme],
    dangerSoft: t.danger,
    skin: '#FFD9B8',
    /** Poignée d'une feuille. */
    grabber: isDark ? 'rgba(245,243,247,0.24)' : 'rgba(26,22,38,0.18)',
    wineDeep: '#8C1D4F',
    google: { red: '#EA4335', blue: '#4285F4', yellow: '#FBBC05', green: '#34A853' },
    leaf: '#4CB944',
    stem: '#2F8F2A',
    /** Ton chemin : étapes rondes en relief (faite, du jour, à venir), bandeau de la séance du jour, lune. */
    relief: {
      done: t.accent,
      doneEdge: '#B38100',
      nowEdge: isDark ? '#C4B5D1' : '#000000',
      moon: '#C9B8FF',
      locked: t.surface,
      lockedEdge: isDark ? '#0C010F' : '#D8CFC1',
      lockedInk: t.texte2,
      lockedRing: isDark ? '#3A2A48' : '#D8CFC1',
      unit: t.carte,
      unitEdge: t.filet,
      path: isDark ? '#2A1A36' : '#E3DACC',
    },
  };
});

/** Voiles récurrents (encre du mode sur un fond). */
export const veil = live((t) => ({
  line: t.filet,
  hairline: t.filet,
  glass: alpha(t.encre, 0.05),
  glassStrong: alpha(t.encre, 0.1),
  track: alpha(t.encre, 0.08),
  off: alpha(t.encre, 0.16),
  text: alpha(t.encre, 0.85),
  scrim: t.voile,
  darkGlass: alpha(SCENE_INK, 0.35),
  darkLabel: alpha(SCENE_INK, 0.55),
}));

/** Opacités partagées. `dim` = la partie estompée des titres (`.dim` des maquettes). */
export const opacity = { dim: 0.38, mute: 0.7, disabled: 0.4, ghost: 0.5 } as const;

/**
 * Échelle de densité (docs/DESIGN.md) : intérieur des cartes, écart entre blocs, hauteur des lignes, corps des textes.
 * Les composants partagés la lisent ; un écran ne compense pas avec ses propres marges.
 */
export const density = {
  /** Intérieur d'une carte ordinaire (charte : 12). */
  cardPad: 12,
  /** Écart entre deux cartes / blocs d'un écran (charte : 12). */
  gap: 12,
  /** Ligne d'entrée (visuel, titre, une ligne grise). */
  entryRow: 56,
  /** Ligne de liste (réglages, historique). */
  listRow: 52,
  /** Titre de carte / de ligne, et ligne secondaire. */
  title: 16,
  secondary: 13,
} as const;

/** Tailles d'interaction et de composants. `fab` : bouton rond flottant (44 pt). */
export const size = {
  touch: 44,
  fab: 44,
  button: { sm: 40, md: 48, lg: 52 },
  /** Barre d'onglets flottante (pilule de verre, charte : 64). */
  tabBar: 64,
  /** Écart entre la barre d'onglets et une carte flottante posée au-dessus d'elle. */
  aboveTabBar: 12,
  heart: 14,
  border: 1,
  ring: 2,
} as const;

/** Ombres douces du mode : `card` (cartes blanches, aucune en sombre), `soft` et `lift` (éléments flottants), `object`. */
export const shadow = live((t) => ({ card: t.ombre.carte, soft: t.ombre.flottant, lift: t.ombre.flottant, object: t.ombre.objet }));

/** Ressort Reanimated (`withSpring`) : amortissement, raideur, masse. */
export interface SpringToken {
  readonly damping: number;
  readonly stiffness: number;
  readonly mass?: number;
}

/**
 * Durées, ressorts et courbes des animations (docs/MOTION.md → Jetons).
 * Durées en ms. Ressorts : `press` raide sans rebond (boutons), `pop` un rebond (pastilles, tuiles, bulles),
 * `soft` lent sans rebond (feuilles, panneaux), `plush` deux rebonds amortis (pets, objets).
 * Courbes : cubiques de Bézier (`[x1, y1, x2, y2]`) à passer à `Easing.bezier` (voir `ease` de `lib/motion`).
 */
export const motion = {
  /** Retour d'appui, bascule. */
  instant: 90,
  /** Fondus, petites apparitions. */
  fast: 160,
  /** Entrées de cartes, changements d'onglet. */
  base: 240,
  /** Barres, compteurs, révélations. */
  slow: 420,
  /** Fêtes, entrées de pet. */
  scene: 700,
  /** Décalage entre deux éléments d'une cascade. */
  stagger: 45,
  /** Au-delà de ce rang, les éléments d'une cascade arrivent d'un bloc. */
  staggerMax: 8,
  /** Respiration d'un pet au repos (demi-cycle). */
  breath: 1300,
  spring: {
    press: { damping: 30, stiffness: 520, mass: 0.6 },
    pop: { damping: 14, stiffness: 180, mass: 1 },
    soft: { damping: 20, stiffness: 110, mass: 1 },
    plush: { damping: 8, stiffness: 170, mass: 0.9 },
  },
  curve: {
    /** Courbe par défaut (glissements, changements d'état). */
    standard: [0.2, 0, 0, 1],
    /** Entrées : part vite, se pose doucement. */
    out: [0.16, 1, 0.3, 1],
    /** Sorties : démarre doucement, file. */
    in: [0.4, 0, 1, 1],
    /** Allers-retours (boucles, respiration). */
    inOut: [0.65, 0, 0.35, 1],
  },
  /** Alias historiques (= `spring.press`, `spring.pop`). */
  press: { damping: 30, stiffness: 520, mass: 0.6 },
  pop: { damping: 14, stiffness: 180, mass: 1 },
} as const satisfies {
  spring: Record<'press' | 'pop' | 'soft' | 'plush', SpringToken>;
  curve: Record<'standard' | 'out' | 'in' | 'inOut', readonly [number, number, number, number]>;
  press: SpringToken;
  pop: SpringToken;
  [k: string]: unknown;
};

/**
 * Création du minimoa : pastille (son halo) et fond de sa scène, la nuit (« un héros par écran » : la couleur du
 * minimoa ne vit que dans son halo, `halo`).
 */
const NIGHT_SCENE = [themes.dark.fond, themes.dark.fond] as const;
export const craft = {
  nino: { swatch: speciesHalo.nino, halo: speciesHalo.nino, gradient: NIGHT_SCENE },
  suzie: { swatch: speciesHalo.suzie, halo: speciesHalo.suzie, gradient: NIGHT_SCENE },
  gaston: { swatch: speciesHalo.gaston, halo: speciesHalo.gaston, gradient: NIGHT_SCENE },
  pia: { swatch: speciesHalo.pia, halo: speciesHalo.pia, gradient: NIGHT_SCENE },
} as const satisfies Record<keyof typeof speciesColor, { swatch: string; halo: string; gradient: readonly [string, string] }>;

/** Grand panneau de Minimoa+ : une carte du mode (plus de prune). */
export const plusGradient = live((t) => ({ colors: [t.carte, t.carte] as readonly [string, string] }));

/** Fond de la feuille Minimoa+ : le fond du mode. */
export const plusBackdrop = live((t) => ({ colors: [t.fond, t.fond, t.fond] as const, locations: [0, 0.38, 0.7] as const }));

/** Couleur d'un minimoa dans les conversations (disque d'avatar, nom au-dessus des bulles) : sa couleur d'espèce. */
export const petTint = { nino: speciesColor.nino, suzie: speciesColor.suzie, gaston: speciesColor.gaston, pia: speciesColor.pia } as const;

/** Teinte pastel d'un type de lieu (passe « chaleur ») : jetons `pastel` du mode courant. */
type PastelKey = 'bar' | 'cafe' | 'restaurant' | 'bistrot' | 'parc' | 'cinema' | 'musee' | 'marche' | 'jeux';
const PASTEL_OF: Record<PlaceKind, PastelKey> = {
  bar: 'bar',
  bistrot: 'bistrot',
  cafe: 'cafe',
  restaurant: 'restaurant',
  cafe_jeux: 'jeux',
  cinema: 'cinema',
  musee: 'musee',
  marche: 'marche',
  parc: 'parc',
  place: 'parc',
  balade: 'parc',
};
export function placePastel(kind: PlaceKind): string {
  return theme.pastel[PASTEL_OF[kind]];
}
