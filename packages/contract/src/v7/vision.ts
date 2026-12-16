/**
 * Contrat « vision » : qui est la personne, sa vision de la vie (5 axes), la compatibilité expliquée et la carte. Ce fichier ne dépend que de zod et du domaine (pas de `../index`, pour éviter un import
 * circulaire) ; les schémas qui ont besoin d'une personne (`PersonZ`) sont dans `index.ts` (SuggestionZ, MapZ).
 */
import { AXIS_SIDES, AXIS_STRENGTHS, GENDERS, LOCALES, SPECIES, VISION_AXES } from '@blowy/domain';
import { z } from 'zod';

const Iso = z.string();

// ── Qui tu es ────────────────────────────────────────────────────────────────
/**
 * femme · homme · non_binaire · non_dit (« je préfère ne pas dire »). Ne filtre rien (spéc. §27). On ne demande plus
 * ce que les gens cherchent : `seeking`, `whom` et `consents.sensitive` envoyés par une ancienne app sont ignorés.
 */
export const GenderZ = z.enum(GENDERS);
/** Langue des textes renvoyés par l'API. */
export const LocaleZ = z.enum(LOCALES);
export type Gender = z.infer<typeof GenderZ>;
export type Locale = z.infer<typeof LocaleZ>;

/** Une réponse au test de vision : l'identifiant de la situation et le choix (0 ou 1). */
export const VisionAnswerZ = z.object({ questionId: z.string().min(1).max(40), choice: z.union([z.literal(0), z.literal(1)]) });
export type VisionAnswer = z.infer<typeof VisionAnswerZ>;

/** Un point (degrés décimaux). */
export const LatLngZ = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) });
export type LatLng = z.infer<typeof LatLngZ>;

/** Ville choisie (Minimoa+) : déplace le centre des rencontres sans bouger. `label` est le nom affiché, choisi par l'app. */
export const ChosenCityZ = LatLngZ.extend({ label: z.string().trim().min(1).max(60) });
export type ChosenCity = z.infer<typeof ChosenCityZ>;

/** Où en est la localisation de la personne (vu par elle seule). */
export const LocationStatusZ = z.object({
  /** Accord donné pour utiliser la position (null : pas d'accord, donc ni carte ni rencontres proches). */
  consentAt: Iso.nullable(),
  /** Dernier relevé (app ouverte seulement). */
  locatedAt: Iso.nullable(),
  /** Zone du domicile : centre arrondi à ~300 m et rayon. Elle ne bouge pas pour une sortie (seulement après 72 h ailleurs). */
  zone: z.object({ center: LatLngZ, radiusKm: z.number() }).nullable(),
  /** Ville choisie (Minimoa+), même si l'abonnement a pris fin. */
  chosenCity: ChosenCityZ.nullable(),
  /** Vrai si la ville choisie sert en ce moment de centre (Minimoa+ actif). */
  chosenCityActive: z.boolean(),
  /**
   * D'où vient la zone : `gps` (position du téléphone, arrondie) ou `manual` (zone choisie à la main, sans
   * localisation, gratuit) ; null sans zone.
   */
  source: z.enum(['gps', 'manual']).nullable(),
  /**
   * Zone choisie à la main (sans localisation) : la ville et le premier jour où elle pourra changer (gratuit : 30 jours
   * après le choix, ce jour peut être passé ; null avec Minimoa+ : quand on veut). Null si la zone vient du téléphone.
   */
  manualArea: z.object({ label: z.string(), nextChangeOn: z.string().nullable() }).nullable(),
});
export type LocationStatus = z.infer<typeof LocationStatusZ>;

/** Le bloc « qui tu es » de `Me` : vu seulement par la personne. */
/** « Tu parles » (D7) : langues parlées, codes ISO 639-1 (deux lettres minuscules), six au plus (doublons retirés par l'API). */
export const SpokenLanguagesZ = z.array(z.string().regex(/^[a-z]{2}$/)).max(6);

export const IdentityZ = z.object({
  gender: GenderZ,
  locale: LocaleZ,
  /** Mode discret : la personne n'apparaît sur la carte de personne (elle reste proposée en rencontre). */
  discreet: z.boolean(),
  location: LocationStatusZ,
  /** « Tu parles » (D7), montrées à la personne seule ; absent d'une ancienne API. */
  languages: z.array(z.string()).optional(),
  /** « Ma photo nette sur la carte » : peut être parmi les cinq photos nettes du jour ; absent d'une ancienne API. */
  mapPhoto: z.boolean().optional(),
});
export type Identity = z.infer<typeof IdentityZ>;

/** Accords donnés à l'écran (cases à cocher explicites). L'API horodate chaque accord. */
export const ConsentsZ = z.object({
  /** Accord pour utiliser la position (obligatoire dès qu'une position est envoyée). */
  location: z.boolean().default(false),
});

/** Champs « qui tu es » de l'inscription (ajoutés à OnboardBody). */
export const OnboardIdentityFields = {
  gender: GenderZ.default('non_dit'),
  locale: LocaleZ.default('fr'),
  consents: ConsentsZ.default({ location: false }),
  /** Position relevée pendant l'inscription (demande `consents.location`). */
  location: LatLngZ.optional(),
  /** Réponses au test de vision, passé avant la connexion. */
  visionAnswers: z.array(VisionAnswerZ).max(24).default([]),
  /** « Tu parles » (D7). */
  languages: SpokenLanguagesZ.optional(),
};

/** Champs « qui tu es » modifiables (ajoutés à UpdateMeBody). `seeking`, `whom`, `sensitiveConsent` d'une ancienne app : ignorés. */
export const UpdateIdentityFields = {
  gender: GenderZ.optional(),
  locale: LocaleZ.optional(),
  discreet: z.boolean().optional(),
  /** « Tu parles » (D7) : remplace la liste ; `[]` l'efface. */
  languages: SpokenLanguagesZ.optional(),
  /** « Ma photo nette sur la carte ». */
  mapPhoto: z.boolean().optional(),
};

/** Position relevée à l'ouverture de l'app. `consent: true` la première fois (accord horodaté). */
export const LocationBody = LatLngZ.extend({ consent: z.boolean().optional() });
export type LocationBody = z.infer<typeof LocationBody>;

// ── Test de vision ───────────────────────────────────────────────────────────
export const VisionAxisZ = z.enum(VISION_AXES);
export type VisionAxisKey = z.infer<typeof VisionAxisZ>;
/** low : pôle − · mid : entre les deux · high : pôle +. */
export const AxisSideZ = z.enum(AXIS_SIDES);
/**
 * Où penche une personne sur un axe, en gros : le côté et une force en trois crans (light : entre les deux, à peine
 * d'un côté ou peu sûr · clear : nettement · strong : très). Jamais la valeur ni la confiance.
 */
export const AxisLeanZ = z.object({ side: AxisSideZ, strength: z.enum(AXIS_STRENGTHS) });
export type AxisLeanDto = z.infer<typeof AxisLeanZ>;


/** Le test : 12 situations à deux choix, une par écran (public : il se passe avant la connexion). */
export const VisionTestZ = z.object({
  title: z.string(),
  intro: z.string(),
  questions: z.array(z.object({ id: z.string(), situation: z.string(), choices: z.tuple([z.string(), z.string()]) })),
});
export type VisionTest = z.infer<typeof VisionTestZ>;

/** Repasser le test après l'inscription : les nouvelles réponses remplacent les anciennes. */
export const VisionTestBody = z.object({ answers: z.array(VisionAnswerZ).min(1).max(24) });
export type VisionTestBody = z.infer<typeof VisionTestBody>;

// ── Profil de vision (vu par son propriétaire) ───────────────────────────────
export const VisionAxisReadingZ = z.object({
  axis: VisionAxisZ,
  name: z.string(),
  /** Ce que l'axe mesure. */
  about: z.string(),
  lowLabel: z.string(),
  highLabel: z.string(),
  /** De −100 (pôle −) à 100 (pôle +). */
  value: z.number().int().min(-100).max(100),
  /** De 0 à 100 : à quel point le minimoa en est sûr. */
  confidence: z.number().int().min(0).max(100),
  side: AxisSideZ,
  /** Formulation : « Plutôt fonder un foyer. » */
  line: z.string(),
});
/** Confiance de chaque axe (0 à 100), telle que le calcul de la vision la donne (W-A3 : « Ta vision se précise »). */
const Confidence = z.number().int().min(0).max(100);
export const AxisConfidencesZ = z.object({ foyer: Confidence, ancrage: Confidence, elan: Confidence, rythme: Confidence, cap: Confidence });
export type AxisConfidences = z.infer<typeof AxisConfidencesZ>;

/**
 * Aperçu du test repassé (`POST /v1/vision/test/preview`, rien n'est enregistré) : la vision qu'on aurait avec ces
 * réponses à la place du test d'avant, le reste des observations gardé. Avant le test et après ces réponses.
 */
export const VisionPreviewZ = z.object({ before: AxisConfidencesZ, after: AxisConfidencesZ });
export type VisionPreview = z.infer<typeof VisionPreviewZ>;

export const VisionProfileZ = z.object({
  /** « Ta vision, pour l'instant ». */
  title: z.string(),
  /** « Indicatif, il s'affine avec toi. » (à afficher). */
  note: z.string(),
  axes: z.array(VisionAxisReadingZ).length(5),
  testDone: z.boolean(),
  /** Test repassé (`POST`) : étoiles gagnées par ces réponses (3 par réponse). Absent ailleurs et d'une API plus ancienne. */
  starsEarned: z.number().int().min(0).optional(),
});
export type VisionProfileDto = z.infer<typeof VisionProfileZ>;

// ── Compatibilité expliquée (vue par l'autre personne) ───────────────────────
/**
 * Pourquoi le minimoa présente quelqu'un : 3 points communs et 1 différence à explorer. C'est tout ce que
 * l'autre voit de ta vision (jamais tes chiffres, jamais « qui tu veux rencontrer »).
 * `mine` / `theirs` (sur ces 4 axes seulement) : où penche chacun, en gros (côté et cran), pour placer les deux
 * repères. Absents d'une réponse plus ancienne.
 */
const ExplainedAxisZ = z.object({ axis: VisionAxisZ, name: z.string(), text: z.string(), mine: AxisLeanZ.optional(), theirs: AxisLeanZ.optional() });
export const MatchExplanationZ = z.object({
  commonTitle: z.string(),
  common: z.array(ExplainedAxisZ).length(3),
  exploreTitle: z.string(),
  explore: ExplainedAxisZ,
});
export type MatchExplanation = z.infer<typeof MatchExplanationZ>;

// ── Carte : briques (le schéma complet MapZ est dans index.ts) ───────────────
/** ?lat=&lng=&radiusKm= : Minimoa+ seulement, pour regarder ailleurs (rayon de 25 km au plus). Sans paramètre : sa zone. */
export const MapQuery = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(0.5).max(25).optional(),
  /** « 1 » : renvoyer aussi `everyone` (tous les minimoas de la zone). */
  everyone: z.enum(['1']).optional(),
  /**
   * Personnes présentées aujourd'hui (ids séparés par des virgules, 20 au plus), lues par l'app dans ses rencontres :
   * nettes sur la carte seulement si elles sont aussi compatibles et dans ta zone (vérifié par le serveur).
   */
  known: z.string().max(800).optional(),
});
export type MapQuery = z.infer<typeof MapQuery>;

/** Silhouettes floues au-delà de ce qu'on peut voir : un nombre et des positions grossières (~2 km), sans identité. */
export const MapBeyondZ = z.object({
  count: z.number().int().min(0),
  /** Dont celles à 85 % ou plus (`STRONG_MATCH`). */
  strong: z.number().int().min(0).default(0),
  label: z.string(),
  blurred: z.array(LatLngZ),
});

/**
 * Carte « Autour de toi » sans Minimoa+ (builds « une idée », décision du 13 déc. 2026) : les minimoas compatibles dans
 * le rayon visible, en un nombre et des silhouettes floues (~2 km), sans identité ni position exacte.
 */
export const MapAroundZ = z.object({
  count: z.number().int().min(0),
  label: z.string(),
  blurred: z.array(LatLngZ),
  /** L'espèce du minimoa de chaque silhouette, même ordre que `blurred` (médaillons de W-Carte) ; ni visage ni nom. Absent d'une API plus ancienne. */
  species: z.array(z.enum(SPECIES)).optional(),
});
export type MapAround = z.infer<typeof MapAroundZ>;

export const visionRoutes = {
  /** GET, public : le test. POST (connecté) : le repasser. */
  visionTest: () => '/v1/vision/test',
  /** POST (`VisionTestBody`) : aperçu du test repassé, rien n'est enregistré. */
  visionTestPreview: () => '/v1/vision/test/preview',
  /** GET : ta vision, pour l'instant. */
  vision: () => '/v1/vision',
  /** POST : position relevée (app ouverte) · DELETE : oublier la position et retirer l'accord. */
  location: () => '/v1/me/location',
  /** PUT : changer de ville (Minimoa+) · DELETE : revenir à sa zone. */
  city: () => '/v1/me/city',
  /** PUT : choisir sa zone à la main, sans localisation (gratuit ; corps `ChosenCityZ`). DELETE `location` l'oublie. */
  area: () => '/v1/me/area',
  /** GET : la carte. */
  map: () => '/v1/map',
} as const;
