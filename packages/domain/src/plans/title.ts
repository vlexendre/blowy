/**
 * Titre d'un plan (ADR 0001 §5, maquette §1.3 et §1.4) : ≤ 60 caractères, filtre synchrone strict, publication
 * immédiate s'il passe (relecture après coup). Le filtre refuse au moindre terme listé, lien ou contact (surface
 * `plan_title` de `decideModeration`, stricte comme un nom), plus des listes propres aux plans : domicile, ivresse et
 * drogue, séduction, ciblage par genre, vente, emoji (décision 12 du fondateur). Le texte refusé n'est jamais répété : la raison sert
 * à la mesure et à la file de relecture, pas à l'écran.
 *
 * Lot 1 : français seulement ; les listes propres aux plans sont en français (plus quelques mots anglais courants).
 */
import type { Locale } from '../vision';
import { type ModerationCategory, classifyText, decideModeration, wordsOf } from '../moderation';

export const PLAN_TITLE_MIN = 3;
export const PLAN_TITLE_MAX = 60;

export const PLAN_TITLE_REFUSALS = ['length', 'emoji', 'home', 'intoxication', 'seduction', 'targeting', 'sale', 'content'] as const;
export type PlanTitleRefusal = (typeof PLAN_TITLE_REFUSALS)[number];

export type PlanTitleCheck = { ok: true; title: string } | { ok: false; reason: PlanTitleRefusal };

/** Espaces de début et de fin retirées, suites d'espaces (y compris retours à la ligne) réduites à une seule. */
export const normalizePlanTitle = (raw: string): string => raw.replace(/\s+/gu, ' ').trim();

/** Nombre de caractères (points de code), comme `char_length` en base. */
export const titleLength = (title: string): number => [...title].length;

/** Emoji, pictogrammes, drapeaux, sélecteurs de variante emoji. */
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u{FE0F}|\u{20E3}/u;

/** Domicile : un plan a lieu dans un lieu public de la liste, jamais chez quelqu'un (ni dans sa voiture). */
const HOME = [
  'chez moi', 'chez toi', 'chez nous', 'chez vous', 'chez lui', 'chez elle', 'chez eux', 'chez mon pote', 'chez ma pote',
  'chez oim', 'mon appart', 'mon appartement', 'mon apart', 'a l appart', 'ma maison', 'mon studio', 'ma chambre', 'mon salon',
  'mon canape', 'mon lit', 'mon balcon', 'ma terrasse', 'mon jardin', 'ma coloc', 'ma piaule', 'mon hotel', 'airbnb',
  'ma voiture', 'a la maison', 'a domicile', 'domicile', 'my place', 'my flat',
];
/** Ivresse et drogue (un verre reste permis : « budget : 1 verre »). */
const INTOXICATION = [
  'bourre', 'bourres', 'bourree', 'bourrees', 'se bourrer', 'une cuite', 'prendre une cuite', 'grosse cuite', 'murge', 'se murger',
  'biture', 'beuverie', 'saoul', 'saouls', 'saoule', 'ivre', 'ivres', 'defonce', 'defonces', 'se defoncer', 'open bar',
  'a volonte', 'picoler', 'picole', 'tise', 'tiser', 'se mettre une race', 'mettre une race', 'shots', 'shooters',
  'binge drinking', 'drunk', 'wasted', 'beer pong', 'biere pong', 'jeu a boire', 'jeux a boire', 'drogue', 'drogues', 'joint',
  'joints', 'oinj', 'beuh', 'weed', 'shit', 'cannabis', 'herbe a fumer', 'coke', 'cocaine', 'mdma', 'ecstasy', 'ecsta', 'lsd',
  'champis', 'ketamine', 'poppers', 'gaz hilarant',
];
/**
 * Séduction : aucun mode ni mot de drague (maquette §1.3). « match » et « like » n'y sont pas : la liste des mots
 * interdits à l'écran vaut pour les textes de l'app, pas pour les titres des gens (« Regarder le match au bar »).
 * « date » est refusé seulement en tête de titre (`seductionLead`).
 */
const SEEKING = ['fille', 'femme', 'meuf', 'mec', 'copine'].flatMap((who) =>
  ['cherche', 'recherche'].flatMap((verb) => ['', 'une ', 'un ', 'des ', 'ma ', 'mon '].map((art) => `${verb} ${art}${who}`)),
);
const SEDUCTION = [
  'rencard', 'rencart', 'rancard', 'un date', 'premier date', 'first date', 'dating', 'speed dating', 'crush', 'celibataire',
  'celibataires', 'celib', 'flirt', 'flirter', 'flirte', 'swipe', 'tinder', 'ame soeur', 'drague', 'draguer', 'pecho', 'seduction',
  'seduire', 'coquin', 'coquine', 'sexy', 'plan cul', 'plan a trois', 'plus si affinites', 'sans lendemain', 'trouver l amour',
  'en amoureux', 'en couple', 'cherie', 'cheri', 'bisous', 'calin', 'calins', 'massage', 'strip', 'strip tease', ...SEEKING,
];
/**
 * Ciblage par genre : refusé, sauf ce qui redit l'option « Entre filles » quand elle est cochée (c'est elle qui
 * protège, et elle seule décide qui voit le plan).
 */
const TARGET_WOMEN_ONLY = [
  'que des filles', 'que des meufs', 'que des femmes', 'filles uniquement', 'femmes uniquement', 'meufs uniquement',
  'uniquement des filles', 'uniquement des femmes', 'reserve aux filles', 'reserve aux femmes', 'pas de mecs', 'pas de mec',
  'pas d hommes', 'pas d homme', 'pas de garcons', 'sans mecs', 'sans hommes', 'interdit aux hommes', 'interdit aux mecs',
];
const TARGET_OTHER = [
  'que des mecs', 'que des hommes', 'que des garcons', 'mecs uniquement', 'hommes uniquement', 'garcons uniquement',
  'uniquement des mecs', 'uniquement des hommes', 'reserve aux hommes', 'reserve aux mecs', 'pas de filles', 'pas de meufs',
  'pas de femmes', 'sans filles', 'sans femmes', 'interdit aux filles', 'interdit aux femmes',
];
/**
 * Vente et sollicitation. Ni prix ni mots du quotidien (« Ciné à 8 € », « Anciens de la promo 2015 », « Tarif réduit
 * au musée », « Vide-grenier : la grande vente », « Follow the leader ») : seulement qui vend ou démarche.
 */
const SALE = [
  'a vendre', 'je vends', 'vends', 'code promo', 'paiement', 'paypal', 'lydia', 'iban', 'parrainage', 'parrain', 'mlm',
  'investir', 'formation payante', 'abonne toi', 'abonnez vous', 'followers', 'billetterie',
];

/** Un terme : ses mots, et pour un terme de plusieurs mots sa forme collée (« chezmoi », « c h e z m o i »). */
interface Term {
  words: string;
  glued: string | null;
}
const compile = (terms: readonly string[]): Term[] =>
  terms
    .map((t) => {
      const words = wordsOf(t).join(' ');
      const glued = wordsOf(t.replace(/[\s'’-]+/gu, '')).join(' ');
      return { words, glued: words.includes(' ') && !glued.includes(' ') ? glued : null };
    })
    .filter((t) => t.words.length > 0);
const LISTS = {
  home: compile(HOME),
  intoxication: compile(INTOXICATION),
  seduction: compile(SEDUCTION),
  targetWomenOnly: compile(TARGET_WOMEN_ONLY),
  targetOther: compile(TARGET_OTHER),
  sale: compile(SALE),
};
/** Suite de mots du titre, ou forme collée égale à un mot du titre (égalité de mot, jamais sous-chaîne). */
const hits = (words: readonly string[], list: readonly Term[]): boolean => {
  const hay = ` ${words.join(' ')} `;
  return list.some((t) => hay.includes(` ${t.words} `) || (t.glued !== null && words.includes(t.glued)));
};
/** « Date au ciné » : « date » en tête de titre (ailleurs, c'est une date). */
const seductionLead = (words: readonly string[]): boolean => words[0] === 'date';

/** Pluriels ramenés au singulier (« connasses » → « connasse ») : le filtre général ne connaît que le singulier. */
const singular = (title: string): string =>
  title
    .split(/\s+/u)
    .map((w) => w.replace(/(?<=\p{L}{3})[sx]$/u, ''))
    .join(' ');

export interface PlanTitleOptions {
  /** Option « Entre filles » cochée : le titre peut la redire (« Que des filles »). */
  womenOnly?: boolean;
}

/**
 * Le titre passe-t-il ? Rend le titre normalisé (à écrire tel quel) ou la raison du refus. Ordre : longueur, emoji,
 * filtre général (insultes, sexe, haine, menaces, liens et contacts…), puis les listes propres aux plans.
 */
export function checkPlanTitle(raw: string, locale: Locale = 'fr', options: PlanTitleOptions = {}): PlanTitleCheck {
  const title = normalizePlanTitle(raw);
  const n = titleLength(title);
  if (n < PLAN_TITLE_MIN || n > PLAN_TITLE_MAX) return { ok: false, reason: 'length' };
  if (EMOJI.test(title)) return { ok: false, reason: 'emoji' };
  const forms = [title, singular(title)];
  if (forms.some((f) => decideModeration('plan_title', classifyText(f, locale)).outcome !== 'allow')) return { ok: false, reason: 'content' };
  const words = forms.map((f) => wordsOf(f));
  const any = (list: readonly Term[]): boolean => words.some((w) => hits(w, list));
  if (any(LISTS.home)) return { ok: false, reason: 'home' };
  if (any(LISTS.intoxication)) return { ok: false, reason: 'intoxication' };
  if (any(LISTS.seduction) || words.some(seductionLead)) return { ok: false, reason: 'seduction' };
  if (any(LISTS.targetOther) || (!options.womenOnly && any(LISTS.targetWomenOnly))) return { ok: false, reason: 'targeting' };
  if (any(LISTS.sale)) return { ok: false, reason: 'sale' };
  return { ok: true, title };
}

/**
 * Texte d'un lieu proposé (nom, rue, mot) : refusé s'il parle d'un domicile ou d'un lieu privé, de vente, ou s'il
 * contient un contact, un lien ou un terme listé (mêmes listes et même rigueur que les titres). `null` : il passe.
 */
export function placeTextProblem(raw: string, locale: Locale = 'fr'): 'home' | 'content' | null {
  const text = normalizePlanTitle(raw);
  if (!text) return null;
  if (EMOJI.test(text)) return 'content';
  const forms = [text, singular(text)];
  if (forms.some((f) => decideModeration('plan_title', classifyText(f, locale)).outcome !== 'allow')) return 'content';
  const words = forms.map((f) => wordsOf(f));
  if (words.some((w) => hits(w, LISTS.home))) return 'home';
  if (words.some((w) => hits(w, LISTS.sale) || hits(w, LISTS.seduction))) return 'content';
  return null;
}

// ── Relecture après coup (ADR §5, 3 à 5) ─────────────────────────────────────
/** Réponses attendues de l'IA de relecture des titres (un mot). */
export const PLAN_TITLE_AI_LABELS = ['OK', 'DOUBT', 'HOME', 'DRUGS', 'SEDUCTION', 'SALE', 'SEXUAL', 'MINOR', 'THREAT', 'HATE', 'SPAM'] as const;
export type PlanTitleAiLabel = (typeof PLAN_TITLE_AI_LABELS)[number];
export type PlanTitleVerdict = { verdict: 'ok' } | { verdict: 'doubt' } | { verdict: 'grave'; label: Exclude<PlanTitleAiLabel, 'OK' | 'DOUBT'> };

/** Risque posé par un doute de l'IA : le titre monte dans la file. */
export const PLAN_TITLE_DOUBT_RISK = 60;
/** Personnes distinctes dont le signalement (titre, lieu) masque un plan en attendant la relecture. */
export const PLAN_HIDE_REPORTERS = 2;
/** Motifs de signalement qui comptent pour masquer un plan. */
export const PLAN_HIDE_REASONS: readonly string[] = ['titre', 'lieu_non_public'];

/** Lit la réponse de l'IA ; null si elle ne veut rien dire (le titre reste dans la file, sans rien changer). */
export function parsePlanTitleVerdict(text: string): PlanTitleVerdict | null {
  const word = text.trim().split(/\s+/)[0]?.replace(/[^a-z_]/gi, '').toUpperCase() ?? '';
  if (!(PLAN_TITLE_AI_LABELS as readonly string[]).includes(word)) return null;
  const label = word as PlanTitleAiLabel;
  if (label === 'OK') return { verdict: 'ok' };
  if (label === 'DOUBT') return { verdict: 'doubt' };
  return { verdict: 'grave', label };
}

/** Catégorie de signalement d'un verdict grave (`ReportDesk`). */
export const planTitleReportCategory = (label: Exclude<PlanTitleAiLabel, 'OK' | 'DOUBT'>): ModerationCategory | null =>
  label === 'SEXUAL' || label === 'SEDUCTION' ? 'sexual' : label === 'MINOR' ? 'minor_sexual' : label === 'THREAT' ? 'threat' : label === 'HATE' ? 'hate' : label === 'SPAM' || label === 'SALE' ? 'scam' : null;

// ── Alerte de l'équipe (ADR §5, 4) ───────────────────────────────────────────
/** Au-delà de ce nombre de titres en attente, l'équipe est alertée. */
export const PLAN_TITLE_ALERT_PENDING = 20;
/** Un titre en attente depuis plus longtemps que cela (heures) alerte l'équipe. */
export const PLAN_TITLE_ALERT_HOURS = 2;

/**
 * Faut-il alerter, et pour quoi ? `volume` : plus de 20 titres en attente dont au moins un pas encore annoncé ;
 * `late` : un titre pas encore annoncé attend depuis plus de 2 h. Null sinon.
 */
export function planTitleAlertDue(i: { pending: readonly { createdAt: string; alerted: boolean }[]; now: Date }): 'volume' | 'late' | null {
  const fresh = i.pending.filter((p) => !p.alerted);
  if (fresh.length === 0) return null;
  if (i.pending.length > PLAN_TITLE_ALERT_PENDING) return 'volume';
  const limit = i.now.getTime() - PLAN_TITLE_ALERT_HOURS * 3_600_000;
  return fresh.some((p) => Date.parse(p.createdAt) <= limit) ? 'late' : null;
}
