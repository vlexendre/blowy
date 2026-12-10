/**
 * Jetons de design Minimoa. Depuis la direction « Crème lumineux » (docs/PLANS-MAQUETTE.md §9.13–9.16), l'app lit
 * ses couleurs dans un thème (`themes.light` / `themes.dark`, qui suit le réglage de l'iPhone). La palette V6 (`color`,
 * `gradient`, `toggle`) reste exportée pour le site, l'administration, les e-mails et les widgets, qui n'ont pas encore
 * changé de direction : l'app (`packages/ui`, `apps/mobile`) ne la lit plus.
 */

/** Mode d'apparence : clair par défaut, sombre quand l'iPhone l'est. */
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

/** Encre des scènes et des aplats de couleur des minimoas (5,7:1 sur corail), dans les deux modes. */
export const SCENE_INK = '#1A1626';

const shadow = (o: number, r: number, y: number, e: number, c = SCENE_INK): ShadowToken => ({
  shadowColor: c,
  shadowOpacity: o,
  shadowRadius: r,
  shadowOffset: { width: 0, height: y },
  elevation: e,
});

/** Clair (par défaut) : « Crème lumineux ». */
export const light: ThemeTokens = {
  scheme: 'light',
  fond: '#F6F1E9',
  fondDegrade: ['#F6F1E9', '#FBF8F3'],
  carte: '#FFFFFF',
  surface: '#EFE8DD',
  encre: '#1A1626',
  texte2: '#5F5869',
  filet: 'rgba(26,22,38,0.08)',
  accent: '#B93C17',
  bouton: '#1A1626',
  boutonTexte: '#FFFFFF',
  interrupteur: { on: '#1A1626', off: '#E3DACC', pastille: '#FFFFFF', pastilleOn: '#FFFFFF', bord: 'rgba(26,22,38,0.14)' },
  barre: '#FFFFFF',
  barreActif: '#EFE8DD',
  verre: {
    fond: 'rgba(255,255,255,0.76)',
    lentille: 'rgba(239,232,221,0.6)',
    lentilleBord: 'rgba(255,255,255,0.95)',
    filet: 'rgba(26,22,38,0.08)',
    filetFort: 'rgba(26,22,38,0.32)',
    teinte: 'rgba(255,255,255,0.76)',
    libelle: '#4A4455',
  },
  fonduBas: ['rgba(246,241,233,0)', 'rgba(246,241,233,0.86)'],
  disqueFlou: '#EFE8DD',
  segment: '#FFFFFF',
  pastel: {
    bar: '#FBE3BC',
    cafe: '#F1DBC3',
    restaurant: '#FAD5CA',
    bistrot: '#F1D0C4',
    parc: '#DAE7D0',
    cinema: '#EBD6E5',
    musee: '#D6DFEA',
    marche: '#F5E6B3',
    jeux: '#FCDAC6',
    lilas: '#E9DDF8',
    encre: '#1A1626',
    texte2: '#4E4757',
    trait: '#6F6879',
  },
  aToi: {
    scene: {
      nino: { from: '#FF5A3C', to: '#FF8F6B', texte2: '#3F1A13' },
      suzie: { from: '#FF8FC6', to: '#FFC4DF', texte2: '#4A2A3E' },
      gaston: { from: '#FF7A2E', to: '#FFA24D', texte2: '#3F2410' },
      pia: { from: '#A98BFF', to: '#CDBBFF', texte2: '#2E2250' },
    },
    encre: '#1A1626',
    plein: '#1A1626',
    pleinTexte: '#FFFFFF',
    bord: 'transparent',
  },
  // 0,24 : le texte secondaire reste ≥ 4,5:1 sur le haut du lavis (4,7:1 sur corail).
  lavis: 0.24,
  voile: 'rgba(26,22,38,0.38)',
  danger: '#C62828',
  ok: '#1E7F4F',
  encreScene: SCENE_INK,
  barreStatut: 'dark',
  // « 0 1px 2px rgba(26,22,38,.06), 0 8px 24px rgba(26,22,38,.06) » : une seule ombre en React Native, la plus large.
  ombre: { carte: shadow(0.07, 12, 6, 2), flottant: shadow(0.12, 18, 8, 6), objet: shadow(0.16, 10, 6, 0) },
};

/** Sombre : suit le réglage de l'iPhone. */
export const dark: ThemeTokens = {
  scheme: 'dark',
  fond: '#0E0E12',
  fondDegrade: ['#0E0E12', '#0E0E12'],
  carte: '#1C1C22',
  surface: '#2A2A32',
  encre: '#F5F3F7',
  texte2: '#A3A3AD',
  filet: 'rgba(245,243,247,0.08)',
  accent: '#FF8A65',
  bouton: '#FFFFFF',
  boutonTexte: '#0E0E12',
  interrupteur: { on: '#FFFFFF', off: '#3A3A44', pastille: '#F5F3F7', pastilleOn: '#0E0E12', bord: 'rgba(245,243,247,0.16)' },
  barre: '#1C1C22',
  barreActif: '#2A2A32',
  verre: {
    fond: 'rgba(28,28,34,0.8)',
    lentille: 'rgba(255,255,255,0.08)',
    lentilleBord: 'rgba(255,255,255,0.22)',
    filet: 'rgba(245,243,247,0.12)',
    filetFort: 'rgba(245,243,247,0.42)',
    teinte: 'rgba(28,28,34,0.8)',
    libelle: '#C4C4CC',
  },
  fonduBas: ['rgba(14,14,18,0)', 'rgba(14,14,18,0.86)'],
  disqueFlou: '#2A2A32',
  segment: '#4A4A55',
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
    lilas: '#2E2440',
    encre: '#F5F3F7',
    texte2: '#CFC9D6',
    trait: '#9C95A6',
  },
  aToi: {
    scene: {
      nino: { from: '#5A2418', to: '#36150E', texte2: '#F2CFC6' },
      suzie: { from: '#5A2648', to: '#36182D', texte2: '#F2C9DF' },
      gaston: { from: '#5A3214', to: '#361E0C', texte2: '#F2DAC6' },
      pia: { from: '#3A2A63', to: '#231938', texte2: '#D9CFF5' },
    },
    encre: '#F5F3F7',
    plein: '#FFFFFF',
    pleinTexte: '#1A1626',
    bord: 'rgba(255,255,255,0.14)',
  },
  lavis: 0.22,
  voile: 'rgba(0,0,0,0.55)',
  danger: '#FF6B6B',
  ok: '#3DDC97',
  encreScene: SCENE_INK,
  barreStatut: 'light',
  ombre: { carte: shadow(0, 0, 0, 0, '#000000'), flottant: shadow(0.45, 18, 8, 6, '#000000'), objet: shadow(0.4, 10, 6, 0, '#000000') },
};

export const themes: Readonly<Record<Scheme, ThemeTokens>> = { light, dark };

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
/** Aplat de la scène de chaque minimoa (encre `SCENE_INK` dessus, dans les deux modes). */
export const speciesGradient = {
  nino: 'coral',
  suzie: 'rose',
  gaston: 'orange',
  pia: 'lavande',
} as const satisfies Record<string, GradientName>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
/**
 * Rayons (§9.15), concentriques : un élément posé dans un autre prend `inner(rayonParent, marge)`.
 * `scene` scène du minimoa et feuille · `card` carte · `compact` ligne de liste dans une carte · `button` bouton
 * principal hors carte · `field` champ et puce de choix · `chip` pastille de texte · `tabBar` barre d'onglets et son
 * onglet actif (pilules complètes, décision du fondateur). Anciennes clés : `sm` = champ, `md` = compacte,
 * `lg` = scène, `xl` = scène (le site garde ses propres valeurs).
 */
export const radius = {
  scene: 28,
  sheet: 28,
  card: 22,
  compact: 18,
  button: 14,
  field: 12,
  chip: 10,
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
 * Polices de l'app : Allo partout (Josh Puckett, SIL OFL 1.1, `apps/mobile/assets/fonts/allo` ; 400 et 600 tirés de
 * la police variable de l'administration, mêmes chasses). Graisses plus fines (§9.13) : titres Allo Bold 700 en
 * capitales, corps 400, emphase 600 ; 800 seulement pour le nom du minimoa (`poster`). Le site garde sa propre famille
 * de titres (`web.display`).
 */
export const font = {
  /** Titres : Allo Bold, en capitales, chasse un peu resserrée (`displayTracking`). */
  display: 'Allo_700Bold',
  body: 'Allo_400Regular',
  /** Emphase (600). */
  bodyBold: 'Allo_600SemiBold',
  /** Boutons, puces, libellés : 600 aussi (plus de 800 hors nom du minimoa). */
  bodyHeavy: 'Allo_600SemiBold',
  medium: 'Allo_500Medium',
  /** Nom du minimoa et chiffre héros, un seul par écran (§9.12). */
  poster: 'Allo_800ExtraBold',
  web: { display: "'Anton', sans-serif", body: "'Allo', sans-serif" },
} as const;

/** Fichiers de police que l'app charge (nom → graisse) ; `apps/mobile/app/_layout.tsx` les déclare tous. */
export const FONT_FILES = ['Allo_400Regular', 'Allo_500Medium', 'Allo_600SemiBold', 'Allo_700Bold', 'Allo_800ExtraBold'] as const;

/**
 * Toute taille de titre écrite dans le code (`size={40}`) est une taille « de maquette » V6 : elle est rendue à
 * `DISPLAY_SCALE` près (`displaySize`). Depuis §9.11–9.12, un titre d'écran (`h1`, maquette 40) sort à 24 px, une
 * carte (`h2`) à 17, le nom du minimoa (maquette 56–66) autour de 34–40.
 */
export const DISPLAY_SCALE = 0.6;
/** Titre d'écran : 22–24 px, quelle que soit la taille de maquette (§9.11–9.12). */
export const SCREEN_TITLE_MAX = 24;
/** Affiche (nom du minimoa, chiffre héros) : 40 px au plus, un seul par écran (§9.12). */
export const POSTER_MAX = 40;

/** À partir de cette taille de maquette, un titre est une affiche (nom du minimoa : 66 → 40 px, 56 → 34 en 375). */
export const POSTER_FROM = 56;

/**
 * Taille réellement rendue d'un titre écrit à la taille de maquette `n` : `n × DISPLAY_SCALE`, plafonnée à 24 px pour
 * un titre d'écran (maquettes 40 à 55) et à 40 px pour une affiche (`POSTER_FROM` et plus).
 */
export const displaySize = (n: number): number => Math.min(Math.round(n * DISPLAY_SCALE), n < POSTER_FROM ? SCREEN_TITLE_MAX : POSTER_MAX);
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
  /** 24 px : titre d'écran. */
  h1: display(40),
  /** 18 px : titre de carte. */
  h2: display(30),
  /** 16 px : petit titre. */
  h3: display(26),
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 22 },
  bodyBold: { fontFamily: font.bodyBold, fontSize: 16, lineHeight: 22 },
  bodyHeavy: { fontFamily: font.bodyHeavy, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 18 },
  label: {
    fontFamily: font.bodyHeavy,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
} as const;
export type TypeName = keyof typeof type;
