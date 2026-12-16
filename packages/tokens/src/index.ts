/**
 * Jetons de design Minimoa. Direction « la nuit qui brille » (charte du 13 décembre 2026) : l'app lit ses couleurs
 * dans un thème de nuit unique (`night` ; `themes.light` et `themes.dark` y renvoient tous deux). La palette V6 (`color`,
 * `gradient`, `toggle`) reste exportée pour le site, l'administration, les e-mails et les widgets, qui n'ont pas encore
 * changé de direction : l'app (`packages/ui`, `apps/mobile`) ne la lit plus.
 */

/** Mode d'apparence. Depuis « la nuit qui brille », les deux valeurs donnent le même thème de nuit (`night`). */
export type Scheme = 'light' | 'dark';

/** Ombre portée (iOS / web) + élévation Android. */
export interface ShadowToken {
  readonly shadowColor: string;
  readonly shadowOpacity: number;
  readonly shadowRadius: number;
  readonly shadowOffset: { readonly width: number; readonly height: number };
  readonly elevation: number;
}

/** Jetons sémantiques d'un mode (§9.13). Les composants ne lisent que ceux-ci. */
export interface ThemeTokens {
  readonly scheme: Scheme;
  /** Fond de page, et son léger dégradé vertical (haut → bas). */
  readonly fond: string;
  readonly fondDegrade: readonly [string, string];
  /** Carte (un seul niveau de surface au-dessus du fond), avec son ombre douce en clair. */
  readonly carte: string;
  /** Surface secondaire : puces, champs, onglet actif, disque des visages flous. */
  readonly surface: string;
  /** Encre : texte principal. */
  readonly encre: string;
  /** Texte secondaire. */
  readonly texte2: string;
  /** Filet : bordures et séparateurs. */
  readonly filet: string;
  /** Accent : liens, focus, sélection (jamais un aplat). */
  readonly accent: string;
  /** Bouton principal (un seul par écran) : encre pleine en clair, blanc en sombre. */
  readonly bouton: string;
  readonly boutonTexte: string;
  /** Interrupteur : piste allumée, piste éteinte, pastille. */
  readonly interrupteur: { readonly on: string; readonly off: string; readonly pastille: string; readonly pastilleOn: string; readonly bord: string };
  /** Barre d'onglets flottante et son onglet actif. */
  readonly barre: string;
  readonly barreActif: string;
  /**
   * Barre d'onglets en verre (repli sans Liquid Glass : flou + remplissage translucide) : remplissage, lentille de
   * l'onglet actif, filet d'un pixel (et sa version « Augmenter le contraste »), teinte du verre système, encre des
   * onglets inactifs. Seuils calculés au pire fond passé dessous (bouton encre, carte, scène corail), sans compter le
   * flou : libellé inactif ≥ 4,5:1 (clair : fond 0,76 → 5,6:1 ; sombre : fond 0,80 → 5,1:1).
   */
  readonly verre: {
    readonly fond: string;
    readonly lentille: string;
    readonly lentilleBord: string;
    readonly filet: string;
    readonly filetFort: string;
    readonly teinte: string;
    readonly libelle: string;
  };
  /** Fondu de bord sous la barre : du fond transparent au fond presque plein. */
  readonly fonduBas: readonly [string, string];
  /** Disque teinté derrière une photo floue. */
  readonly disqueFlou: string;
  /** Curseur du contrôle segmenté (« Chat | Le lien ») : blanc en clair, gris moyen en sombre (jamais l'encre). */
  readonly segment: string;
  /**
   * Cartes pastel (passe « chaleur », tour 1 validé) : une teinte par type de lieu, le lilas de « Nino te présente »,
   * avec leurs deux encres (titre, ligne grise). Contrastes : encre ≥ 12:1, ligne grise ≥ 5,9:1 sur chaque teinte.
   */
  readonly pastel: {
    readonly bar: string;
    readonly cafe: string;
    readonly restaurant: string;
    readonly bistrot: string;
    readonly parc: string;
    readonly cinema: string;
    readonly musee: string;
    readonly marche: string;
    readonly jeux: string;
    readonly lilas: string;
    readonly encre: string;
    readonly texte2: string;
    /** Pointillés et anneaux sur pastel (places libres, jours à venir) : ≥ 3:1 sur chaque teinte. */
    readonly trait: string;
  };
  /**
   * Carte « À toi » (V7-Chats) : la scène de l'espèce du minimoa de la personne, ses deux encres et l'aplat (bulle,
   * bouton). Contrastes calculés : encre ≥ 5,7:1 (clair, Nino au pire) et ≥ 10:1 (sombre) au pire point du dégradé ;
   * secondaire ≥ 4,9:1 ; aplat ≥ 5,7:1 sur la scène ; texte de l'aplat 17,7:1.
   */
  readonly aToi: {
    readonly scene: Readonly<Record<'nino' | 'suzie' | 'gaston' | 'pia', { readonly from: string; readonly to: string; readonly texte2: string }>>;
    readonly encre: string;
    readonly plein: string;
    readonly pleinTexte: string;
    readonly bord: string;
  };
  /** Lavis chaud du haut des écrans : opacité de la couleur de l'espèce posée sur le fond, qui s'efface vers le crème. */
  readonly lavis: number;
  /** Voile posé derrière une feuille. */
  readonly voile: string;
  readonly danger: string;
  readonly ok: string;
  /** Encre posée sur les scènes et cartes colorées des minimoas : la même dans les deux modes. */
  readonly encreScene: string;
  /** Barre de statut d'iOS : texte sombre en clair, clair en sombre. */
  readonly barreStatut: 'dark' | 'light';
  readonly ombre: { readonly carte: ShadowToken; readonly flottant: ShadowToken; readonly objet: ShadowToken };
}

/** Encre posée sur une couleur (bouton jaune, scènes et aplats des minimoas). */
export const SCENE_INK = '#1A1203';

const shadow = (o: number, r: number, y: number, e: number, c = SCENE_INK): ShadowToken => ({
  shadowColor: c,
  shadowOpacity: o,
  shadowRadius: r,
  shadowOffset: { width: 0, height: y },
  elevation: e,
});

/**
 * « La nuit qui brille » (charte du 13 décembre 2026) : l'app est de nuit, seulement. Fond nuit, cartes prune, une
 * seule couleur d'interface (le jaune `color.accent`, #FFB800) pour le bouton principal, la sélection, les progressions
 * et les interrupteurs. Les couleurs des minimoas ne vivent que dans leur halo (`speciesHalo`).
 * Libellé inactif de la barre de verre : lilas sur le pire fond passé dessous (bouton jaune vu à travers un verre à
 * 0,80) ≥ 5,4:1, sans compter le flou.
 */
export const night: ThemeTokens = {
  scheme: 'dark',
  fond: '#0C010F',
  fondDegrade: ['#0C010F', '#0C010F'],
  carte: '#1B0F24',
  surface: '#2A1A36',
  encre: '#FFFFFF',
  texte2: '#C4B5D1',
  filet: 'rgba(255,255,255,0.12)',
  accent: '#FFB800',
  bouton: '#FFB800',
  boutonTexte: '#1A1203',
  interrupteur: { on: '#FFB800', off: '#3A2A48', pastille: '#E9E0F0', pastilleOn: '#1A1203', bord: 'rgba(255,255,255,0.14)' },
  barre: '#1B0F24',
  barreActif: '#3D2E48',
  verre: {
    fond: 'rgba(43,26,54,0.8)',
    lentille: 'rgba(255,255,255,0.14)',
    lentilleBord: 'rgba(255,255,255,0.18)',
    filet: 'rgba(255,255,255,0.14)',
    filetFort: 'rgba(255,255,255,0.42)',
    teinte: 'rgba(43,26,54,0.8)',
    libelle: '#C4B5D1',
  },
  fonduBas: ['rgba(12,1,15,0)', 'rgba(12,1,15,0.86)'],
  disqueFlou: '#2A1A36',
  segment: '#3D2E48',
  pastel: {
    bar: '#3B2A12',
    cafe: '#35261B',
    restaurant: '#3E1E18',
    bistrot: '#38201B',
    parc: '#1E2B1F',
    cinema: '#2F1E2B',
    musee: '#1C2533',
    marche: '#332B12',
    jeux: '#3B2519',
    lilas: '#2E1F40',
    encre: '#FFFFFF',
    texte2: '#D9CCE4',
    trait: '#A08FB0',
  },
  aToi: {
    scene: {
      // « Un héros par écran » : plus de scène colorée, la carte prune de la nuit pour toutes les espèces.
      nino: { from: '#1B0F24', to: '#1B0F24', texte2: '#C4B5D1' },
      suzie: { from: '#1B0F24', to: '#1B0F24', texte2: '#C4B5D1' },
      gaston: { from: '#1B0F24', to: '#1B0F24', texte2: '#C4B5D1' },
      pia: { from: '#1B0F24', to: '#1B0F24', texte2: '#C4B5D1' },
    },
    encre: '#FFFFFF',
    plein: '#FFB800',
    pleinTexte: '#1A1203',
    bord: 'rgba(255,255,255,0.14)',
  },
  lavis: 0.22,
  voile: 'rgba(0,0,0,0.6)',
  danger: '#FF6B6B',
  ok: '#3DDC97',
  encreScene: SCENE_INK,
  barreStatut: 'light',
  ombre: { carte: shadow(0, 0, 0, 0, '#000000'), flottant: shadow(0.5, 18, 8, 6, '#000000'), objet: shadow(0.4, 10, 6, 0, '#000000') },
};

/**
 * Anciens modes, gardés pour la forme de l'API (`themes.light`, `themes.dark`, `Scheme`) : tous deux donnent la nuit.
 * Il n'y a plus de thème clair, l'app ne suit plus le réglage de l'iPhone.
 */
export const light: ThemeTokens = night;
export const dark: ThemeTokens = night;

export const themes: Readonly<Record<Scheme, ThemeTokens>> = { light: night, dark: night };

/** Palette V6 : site, administration, e-mails, widgets seulement (l'app lit `themes`). */
export const color = {
  night: '#0B0A14',
  panel: '#17142A',
  card: '#221E3C',
  line: '#2E2950',
  mute: '#A9A3C4',
  dark: '#14101F',
  white: '#FFFFFF',
  accent: '#FFB800',
  accentSoft: '#FFD23F',
  /** Médailles de la ligue (V6-Ligue) : argent et bronze. */
  silver: '#D9D6E8',
  bronze: '#E8A15C',
  coral: '#FF5A3C',
  violet: '#8D5CF6',
  rose: '#FF8FC6',
  orange: '#FF9A3D',
  lime: '#A8D52A',
  sky: '#5CE1FF',
  /** Vies d'un lien (cœurs des maquettes V6). */
  heart: '#FF3D6E',
  danger: '#FF4D4D',
  ok: '#3DDC97',
} as const;
export type ColorName = keyof typeof color;

/** Interrupteur V6 (site, administration). L'app : `ThemeTokens.interrupteur` (encre, blanc en sombre). */
export const toggle = {
  on: '#7A45F0',
  off: '#3E3862',
  edge: '#6F6990',
} as const;

/** Dégradés verticaux des grands panneaux. `lavande` : la scène de Pia (encre `SCENE_INK` lisible dessus). */
export const gradient = {
  accent: ['#FFD23F', '#FFB000'],
  orange: ['#FF7A2E', '#FFA24D'],
  coral: ['#FF5A3C', '#FF8F6B'],
  // Bas du dégradé assez foncé pour du texte blanc lisible partout (AA, 4,5:1), même en petit.
  violet: ['#6D3DF0', '#8253F4'],
  rose: ['#FF8FC6', '#FFC4DF'],
  wine: ['#2A0F2E', '#8C1D4F'],
  night: ['#17142A', '#0B0A14'],
  lavande: ['#A98BFF', '#CDBBFF'],
} as const;
export type GradientName = keyof typeof gradient;

/** Couleur de chaque minimoa (§9.13) : Nino corail, Suzie rose, Gaston orange, Pia violet. Vit dans sa scène seulement. */
export const speciesColor = {
  nino: color.coral,
  suzie: color.rose,
  gaston: color.orange,
  pia: '#A98BFF',
} as const;
/**
 * Halo de chaque minimoa (« la nuit qui brille ») : la lueur radiale derrière le héros, et rien d'autre (jamais une
 * couleur d'interface). Les dessins actuels gardent `speciesColor` jusqu'à leur remplacement.
 */
export const speciesHalo = {
  nino: '#C8F31D',
  suzie: '#FF4FB8',
  gaston: '#FF8A1F',
  pia: '#B866FF',
} as const;
/** Aplat de la scène de chaque minimoa (encre `SCENE_INK` dessus, dans les deux modes). */
export const speciesGradient = {
  nino: 'coral',
  suzie: 'rose',
  gaston: 'orange',
  pia: 'lavande',
} as const satisfies Record<string, GradientName>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
/**
 * Rayons (« la nuit qui brille »), concentriques : un élément posé dans un autre prend `inner(rayonParent, marge)`.
 * `scene` scène du minimoa · `sheet` feuille · `card` carte (32) · `tile` tuile (28) · `compact` ligne de liste dans
 * une carte (32 − 12) · `button`, `field`, `chip`, `tabBar` : pilules complètes (boutons, champs, puces, barre
 * d'onglets et son onglet actif). Anciennes clés : `sm`, `md`, `lg`, `xl` (l'administration lit `sm` et `md`).
 */
export const radius = {
  scene: 28,
  sheet: 32,
  card: 32,
  tile: 28,
  compact: 20,
  button: 999,
  field: 999,
  chip: 999,
  tabBar: 999,
  sm: 12,
  md: 18,
  lg: 28,
  xl: 28,
  pill: 999,
} as const;

/** Rayon intérieur d'un élément posé à `marge` du bord d'un parent de rayon `rayonParent` (jamais sous 6). */
export const inner = (rayonParent: number, marge: number): number => Math.max(6, rayonParent - marge);

/**
 * Polices de l'app (« la nuit qui brille ») : titres en Bricolage Grotesque 800 (SIL OFL 1.1,
 * `apps/mobile/assets/fonts/bricolage`), en capitales, interlignage serré, approche −0,02 em ; texte en Allo
 * (Josh Puckett, SIL OFL 1.1, `apps/mobile/assets/fonts/allo`), grotesque neutre de la même famille qu'Inter : corps
 * 400, emphase 600. Le site garde sa propre famille de titres (`web.display`).
 */
export const font = {
  /** Titres : Bricolage Grotesque 800, en capitales, chasse resserrée (`displayTracking`). */
  display: 'BricolageGrotesque_800ExtraBold',
  body: 'Allo_400Regular',
  /** Emphase (600). */
  bodyBold: 'Allo_600SemiBold',
  /** Boutons, puces, libellés : 600 aussi (plus de 800 hors nom du minimoa). */
  bodyHeavy: 'Allo_600SemiBold',
  medium: 'Allo_500Medium',
  /** Nom du minimoa et chiffre héros, un seul par écran (§9.12). */
  poster: 'BricolageGrotesque_800ExtraBold',
  web: { display: "'Anton', sans-serif", body: "'Allo', sans-serif" },
} as const;

/** Fichiers de police que l'app charge (nom → graisse) ; `apps/mobile/app/_layout.tsx` les déclare tous. */
/**
 * Caractères du film d'ouverture seulement (SIL OFL 1.1, fichiers et licences dans `apps/mobile/assets/fonts`) :
 * les titres de la marque, leur version étroite en corps optique 96 (instance de la version variable de Bricolage
 * Grotesque, `apps/mobile/scripts/film-fonts.py`) et Open Runde 400, droit et arrondi, pour les phrases douces.
 */
export const filmFont = {
  display: 'BricolageGrotesque_800ExtraBold',
  condensed: 'BricolageGrotesque_96pt_Condensed_800ExtraBold',
  soft: 'OpenRunde_400Regular',
} as const;
export const FONT_FILES = ['Allo_400Regular', 'Allo_500Medium', 'Allo_600SemiBold', 'Allo_700Bold', 'Allo_800ExtraBold', 'BricolageGrotesque_800ExtraBold'] as const;

/**
 * Toute taille de titre écrite dans le code (`size={40}`) est une taille « de maquette » V6 : elle est rendue à
 * `DISPLAY_SCALE` près (`displaySize`). Depuis « la nuit qui brille », un titre d'écran (`h1`, maquettes 40 à 55) sort
 * à 32 px, une carte (`h2`) à 18, le nom du minimoa (maquette 56–66) autour de 34–40.
 */
export const DISPLAY_SCALE = 0.6;
/** Titre d'écran : 32 px (charte : 28 à 40), quelle que soit la taille de maquette entre 40 et 55. */
export const SCREEN_TITLE_MAX = 32;
/** À partir de cette taille de maquette, un titre est un titre d'écran. */
export const SCREEN_TITLE_FROM = 40;
/** Affiche (nom du minimoa, chiffre héros) : 40 px au plus, un seul par écran (§9.12). */
export const POSTER_MAX = 40;

/** À partir de cette taille de maquette, un titre est une affiche (nom du minimoa : 66 → 40 px, 56 → 34 en 375). */
export const POSTER_FROM = 56;

/**
 * Taille réellement rendue d'un titre écrit à la taille de maquette `n` : `n × DISPLAY_SCALE` sous 40, 32 px pour un
 * titre d'écran (maquettes 40 à 55), `n × DISPLAY_SCALE` plafonné à 40 px pour une affiche (`POSTER_FROM` et plus).
 */
export const displaySize = (n: number): number =>
  n >= POSTER_FROM ? Math.min(Math.round(n * DISPLAY_SCALE), POSTER_MAX) : n >= SCREEN_TITLE_FROM ? SCREEN_TITLE_MAX : Math.round(n * DISPLAY_SCALE);
/** Approche des titres (em) : légèrement resserrée, pour garder l'impact des capitales. */
export const displayTracking = -0.02;
/** Interlignage des titres (proportion du corps rendu). */
export const displayLeading = 1.02;

const display = (n: number) => {
  const px = displaySize(n);
  return {
    fontFamily: font.display,
    fontSize: px,
    lineHeight: Math.round(px * displayLeading),
    letterSpacing: px * displayTracking,
    textTransform: 'uppercase',
  } as const;
};

export const type = {
  /** 40 px : nom du minimoa, chiffre héros (affiche, un seul par écran). */
  hero: { ...display(66), fontFamily: font.poster },
  /** 32 px : titre d'écran. */
  h1: display(40),
  /** 18 px : titre de carte. */
  h2: display(30),
  /** 16 px : petit titre. */
  h3: display(26),
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 22 },
  bodyBold: { fontFamily: font.bodyBold, fontSize: 16, lineHeight: 22 },
  bodyHeavy: { fontFamily: font.bodyHeavy, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18 },
  /** Étiquette en capitales : 13 px, le plus petit texte permis (hors libellés d'onglets, 11 px). */
  label: {
    fontFamily: font.bodyHeavy,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
} as const;
export type TypeName = keyof typeof type;

/**
 * Valeurs exactes des maquettes W-* (« la nuit qui brille », 13 déc. 2026), pour les écrans rendus à l'identique
 * (`packages/ui`, composants « nuit » : `NightCard`, `CtaButton`, `Canvas`…). Mêmes couleurs que `night`, plus les
 * filets, aplats et teintes que les maquettes utilisent mot pour mot.
 */
export const kit = {
  fond: '#0C010F',
  carte: '#1B0F24',
  surface: '#2A1A36',
  blanc: '#FFFFFF',
  texte2: '#C4B5D1',
  jaune: '#FFB800',
  /** Ancienne valeur d'une jauge avant / après (W-B5b). */
  jauneSombre: '#8A6400',
  /** Les trois cercles qui s'éloignent du minimoa qui cherche (W-A8b). */
  anneaux: ['rgba(255,184,0,0.5)', 'rgba(255,184,0,0.3)', 'rgba(255,184,0,0.16)'] as const,
  encreJaune: '#1A1203',
  rose: '#FF4FB8',
  encreRose: '#1A0512',
  dangerTexte: '#FF8C8C',
  lime: '#C8F31D',
  or: '#FFD84A',
  violet: '#B866FF',
  orange: '#FF8A1F',
  /** Filets : carte (0,12), bouton rond et tuile (0,14), champ (0,18), bouton contour (0,22), médaillon (0,25). */
  filetCarte: 'rgba(255,255,255,0.12)',
  filetTuile: 'rgba(255,255,255,0.14)',
  filetChamp: 'rgba(255,255,255,0.18)',
  filetBouton: 'rgba(255,255,255,0.22)',
  filetMedaillon: 'rgba(255,255,255,0.25)',
  pointille: 'rgba(255,255,255,0.3)',
  pointilleFort: 'rgba(255,255,255,0.4)',
  /** Barre d'onglets et son onglet actif. */
  barre: 'rgba(43,26,54,0.72)',
  lentille: 'rgba(255,255,255,0.14)',
  /** Bandeau posé sur la carte, pastille de zone, ombre des titres et des médaillons de la carte. */
  bandeau: 'rgba(27,15,36,0.92)',
  pastilleCarte: 'rgba(27,15,36,0.85)',
  ombreTitre: 'rgba(12,1,15,0.9)',
  ombreMedaillon: 'rgba(0,0,0,0.5)',
  /**
   * Vraie carte de « Rencontres » (Mapbox, style « nuit Minimoa ») : fond prune, rues en verre sombre, parcs et eau qui
   * brillent doucement, noms de quartiers lisibles. Couleurs du style Mapbox (`packages/ui/src/lib/mapStyle.ts`).
   */
  carteNuit: {
    fond: '#120818',
    terre: '#160B1E',
    parc: '#1E3A1C',
    parcLueur: '#3E6B1E',
    eau: '#16254F',
    eauLueur: '#3354C8',
    batiment: '#1D1027',
    rue: '#2B1B38',
    rueBord: '#3A2549',
    grandeRue: '#4A2E5E',
    grandeRueLueur: '#7A4BA8',
    rail: '#3A2747',
    nom: '#D9CDE6',
    nomQuartier: '#A893BE',
    nomHalo: '#0C010F',
  },
  /** Plan dessiné de « Autour de toi » (W-Carte). */
  plan: { fond: '#140A1B', eau: '#101B33', parc: '#17261A', rue: '#2A1A36', cercle: 'rgba(255,184,0,0.07)', silhouette: '#8E77A3', silhouetteBord: '#3A2747' },
  /** Visage flou d'avant le lien (W-Presente) : trois teintes du dégradé. */
  flou: ['#E9B9A0', '#7A4B5E', '#3A2147'] as const,
} as const;
