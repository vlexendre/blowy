/**
 * Titre d'un plan (ADR 0001 §5, maquette §1.3 et §1.4) : ≤ 60 caractères, filtre synchrone strict, publication
 * immédiate s'il passe (relecture après coup). Le filtre refuse au moindre terme listé, lien ou contact (surface
 * `plan_title` de `decideModeration`, stricte comme un nom), plus des listes propres aux plans : domicile, ivresse et
 * drogue, séduction, vente, emoji (décision 12 du fondateur). Le texte refusé n'est jamais répété : la raison sert
 * à la mesure et à la file de relecture, pas à l'écran.
 *
 * Lot 1 : français seulement ; les listes propres aux plans sont en français (plus quelques mots anglais courants).
 */
import type { Locale } from '../vision';
import { classifyText, decideModeration, wordsOf } from '../moderation';

export const PLAN_TITLE_MIN = 3;
export const PLAN_TITLE_MAX = 60;

export const PLAN_TITLE_REFUSALS = ['length', 'emoji', 'home', 'intoxication', 'seduction', 'sale', 'content'] as const;
export type PlanTitleRefusal = (typeof PLAN_TITLE_REFUSALS)[number];

export type PlanTitleCheck = { ok: true; title: string } | { ok: false; reason: PlanTitleRefusal };

/** Espaces de début et de fin retirées, suites d'espaces (y compris retours à la ligne) réduites à une seule. */
export const normalizePlanTitle = (raw: string): string => raw.replace(/\s+/gu, ' ').trim();

/** Nombre de caractères (points de code), comme `char_length` en base. */
export const titleLength = (title: string): number => [...title].length;

/** Emoji, pictogrammes, drapeaux, sélecteurs de variante emoji. */
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u{FE0F}|\u{20E3}/u;

/** Domicile : un plan a lieu dans un lieu public de la liste, jamais chez quelqu'un. */
const HOME = [
  'chez moi', 'chez toi', 'chez nous', 'chez vous', 'chez lui', 'chez elle', 'chez eux', 'chez mon pote', 'chez ma pote',
  'mon appart', 'mon appartement', 'mon apart', 'ma maison', 'mon studio', 'ma chambre', 'mon salon', 'mon canape', 'mon lit',
  'mon balcon', 'ma terrasse', 'mon jardin', 'ma coloc', 'a la maison', 'a domicile', 'domicile', 'my place', 'my flat',
];
/** Ivresse et drogue (un verre reste permis : « budget : 1 verre »). */
const INTOXICATION = [
  'bourre', 'bourres', 'bourree', 'bourrees', 'se bourrer', 'une cuite', 'prendre une cuite', 'grosse cuite', 'murge', 'se murger',
  'biture', 'beuverie', 'saoul', 'saouls', 'saoule', 'ivre', 'ivres', 'defonce', 'defonces', 'se defoncer', 'open bar',
  'alcool a volonte', 'biere a volonte', 'bieres a volonte', 'vin a volonte', 'shots', 'shooters', 'binge drinking', 'drunk', 'wasted',
  'beer pong', 'biere pong', 'jeu a boire', 'jeux a boire', 'drogue', 'drogues', 'joint', 'joints', 'oinj', 'beuh', 'weed', 'shit',
  'cannabis', 'herbe a fumer', 'coke', 'cocaine', 'mdma', 'ecstasy', 'ecsta', 'lsd', 'champis', 'ketamine', 'poppers',
  'gaz hilarant',
];
/** Séduction : aucun mode ni mot de drague (maquette §1.3). */
const SEDUCTION = [
  'match', 'matcher', 'rencard', 'rencart', 'rancard', 'un date', 'premier date', 'first date', 'dating', 'crush', 'celibataire',
  'celibataires', 'celib', 'flirt', 'flirter', 'flirte', 'swipe', 'like', 'liker', 'ame soeur', 'drague', 'draguer', 'pecho',
  'seduction', 'seduire', 'coquin', 'coquine', 'plan cul', 'sans lendemain', 'speed dating', 'en couple', 'cherie', 'cheri',
  'bisous', 'calin', 'calins',
];
/** Vente et sollicitation (« on n’achète rien » reste permis). */
const SALE = [
  'a vendre', 'je vends', 'vends', 'vente', 'promo', 'code promo', 'reduction', 'tarif', 'payant', 'payante', 'paiement', 'paypal',
  'lydia', 'iban', 'parrainage', 'parrain', 'mlm', 'business', 'opportunite', 'investir', 'formation payante', 'abonne toi',
  'abonnez vous', 'follow', 'followers', 'billetterie', 'entree payante', 'euros',
];
const MONEY = /\d\s*(?:€|\$|£)|(?:€|\$|£)\s*\d/u;

const compile = (terms: readonly string[]): string[] => terms.map((t) => wordsOf(t).join(' ')).filter((t) => t.length > 0);
const LISTS = {
  home: compile(HOME),
  intoxication: compile(INTOXICATION),
  seduction: compile(SEDUCTION),
  sale: compile(SALE),
};
const hits = (words: readonly string[], list: readonly string[]): boolean => {
  const hay = ` ${words.join(' ')} `;
  return list.some((t) => hay.includes(` ${t} `));
};

/** Pluriels ramenés au singulier (« connasses » → « connasse ») : le filtre général ne connaît que le singulier. */
const singular = (title: string): string =>
  title
    .split(/\s+/u)
    .map((w) => w.replace(/(?<=\p{L}{3})[sx]$/u, ''))
    .join(' ');

/**
 * Le titre passe-t-il ? Rend le titre normalisé (à écrire tel quel) ou la raison du refus. Ordre : longueur, emoji,
 * filtre général (insultes, sexe, haine, menaces, liens et contacts…), puis les listes propres aux plans.
 */
export function checkPlanTitle(raw: string, locale: Locale = 'fr'): PlanTitleCheck {
  const title = normalizePlanTitle(raw);
  const n = titleLength(title);
  if (n < PLAN_TITLE_MIN || n > PLAN_TITLE_MAX) return { ok: false, reason: 'length' };
  if (EMOJI.test(title)) return { ok: false, reason: 'emoji' };
  const forms = [title, singular(title)];
  if (forms.some((f) => decideModeration('plan_title', classifyText(f, locale)).outcome !== 'allow')) return { ok: false, reason: 'content' };
  const words = forms.map((f) => wordsOf(f));
  const any = (list: readonly string[]): boolean => words.some((w) => hits(w, list));
  if (any(LISTS.home)) return { ok: false, reason: 'home' };
  if (any(LISTS.intoxication)) return { ok: false, reason: 'intoxication' };
  if (any(LISTS.seduction)) return { ok: false, reason: 'seduction' };
  if (any(LISTS.sale) || MONEY.test(title)) return { ok: false, reason: 'sale' };
  return { ok: true, title };
}
