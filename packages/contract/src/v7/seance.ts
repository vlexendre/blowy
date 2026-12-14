/**
 * La séance du jour commune (docs/adr/0001-plans.md, Correction C2) : `GET /v1/seance`, `POST /v1/seance/reponses`.
 * Tout par ajout : routes et schémas neufs ; les formes de question et d'option sont celles du chemin (pas recopiées).
 * Les anciennes builds gardent `/v1/chemin`.
 */
import { z } from 'zod';
import { CheminEmptyZ, CheminQuestionZ, MascotZ } from './chemin';
// Circulaire (`../index`) : lu au premier usage (`z.lazy`), comme dans v7/plans.ts.
import { CheminPersonZ } from '../index';

const Person = z.lazy(() => CheminPersonZ);
import { MyPlanZ, PlanCardZ } from './plans';
import { AxisConfidencesZ } from './vision';

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** `GET /v1/seance` : la séance du jour, la même pour tout le monde. */
export const DailySeanceZ = z.object({
  day: Day,
  /** `todo` : à faire ; `done` : faite (les réponses de chacun restent privées). */
  state: z.enum(['todo', 'done']),
  /** Titre de l'étape du jour (« Recharger les batteries »). */
  title: z.string(),
  /** Ce que dit le minimoa avant la première question. */
  intro: z.string(),
  /** Les 5 questions, dans l'ordre (vide si le catalogue n'a rien à servir). */
  questions: z.array(CheminQuestionZ).max(5),
  /** Le minimoa animé (null : image habituelle). */
  mascot: MascotZ.nullable(),
  /**
   * La série sobre (ADR C1 bis) : jours de séance faite d'affilée (un jour manqué ne casse rien, deux la font repartir
   * à la séance suivante ; l'app ne montre la puce qu'à partir de 2) et la semaine, lundi → dimanche.
   */
  streak: z
    .object({
      current: z.number().int().min(0),
      week: z.array(z.boolean()).length(7),
      /**
       * D12 · Les trois dernières semaines (la plus ancienne d'abord), lundi → dimanche : `done` (toutes ses réponses,
       * « je passe » compris), `missed` (jour passé sans séance complète), `future` (aujourd'hui pas encore faite, ou
       * plus tard), `none` (avant la création du compte ou la première séance commune : rien à faire). Absent : ancienne API.
       */
      weeks: z.array(z.object({ monday: z.string(), days: z.array(z.enum(['done', 'missed', 'future', 'none'])).length(7) })).max(3).optional(),
    })
    .optional(),
  /**
   * D11 · Séance faite (`state: 'done'`) : la fin de séance relisible toute la journée, comme `POST` l'a rendue (mêmes
   * personnes du jour, figées ; le plan de ce soir et « Aujourd’hui à … » à jour). Absent tant qu'elle n'est pas faite.
   */
  result: z.lazy(() => SeanceResultZ).optional(),
});
export type DailySeance = z.infer<typeof DailySeanceZ>;

/** Une réponse : un choix, une position de curseur, ou « je passe » (ne compte pour rien). */
export const SeanceAnswerZ = z.object({
  questionId: z.string().min(1).max(60),
  optionId: z.string().min(1).max(40).optional(),
  value: z.number().int().min(0).max(100).optional(),
  skipped: z.boolean().optional(),
});
/** Les réponses du jour, en une fois. Idempotent : renvoyer rend le même résultat. */
export const SeanceAnswersBody = z.object({
  day: Day,
  answers: z.array(SeanceAnswerZ).min(1).max(5),
});
export type SeanceAnswersBody = z.infer<typeof SeanceAnswersBody>;

/** Résultat d'une séance : ce que le minimoa a retenu, le plan qu'il tend ce soir, mon plan confirmé de ce soir. */
export const SeanceResultZ = z.object({
  day: Day,
  alreadyRecorded: z.boolean(),
  /** Une phrase sur toi (aucune si tout a été passé). */
  learned: z.string().nullable(),
  /** Le plan tendu ce soir dans ma ville, sa phrase, et combien d'autres il y a ; null si aucun. */
  tonight: z.object({ plan: PlanCardZ, why: z.string().nullable(), others: z.number().int().min(0) }).nullable(),
  /** Mon plan confirmé de ce soir (« Ce soir, tu sors »), sinon null. */
  mine: MyPlanZ.nullable(),
  /**
   * « Aujourd’hui à Paris, 62 % ont répondu comme toi à … » : part réelle (arrondie vers le bas) dans ma ville, à partir
   * de 50 réponses et de 10 réponses pareilles ; null sinon. Absent : ancienne API.
   */
  todayIn: z.object({ city: z.string(), line: z.string() }).nullable().optional(),
  /**
   * « Ta personne du jour », en plus du plan : les présentations du jour qui ont répondu comme moi à la séance commune
   * (une, ou trois avec Minimoa+ : `entitlements.peopleOfDay`), même forme que Ton chemin (`CheminPerson`, vignette très
   * floue, jamais leurs réponses). Vide : `peopleEmpty` dit pourquoi. Absent : ancienne API.
   */
  people: z.array(Person).max(3).optional(),
  peopleEmpty: CheminEmptyZ.nullable().optional(),
  /** W-B5b : étoiles gagnées par ces réponses (3 par réponse, « je passe » exclu ; 0 si déjà enregistrées). Absent : ancienne API. */
  starsEarned: z.number().int().min(0).optional(),
  /** W-B5b : confiance des axes avant et après ces réponses. Absent : ancienne API. */
  vision: z.object({ before: AxisConfidencesZ, after: AxisConfidencesZ }).optional(),
});
export type SeanceResult = z.infer<typeof SeanceResultZ>;

/**
 * Moi › « Ce que Nino sait de toi » (`GET /v1/me/known`, ADR C4, règle 5) : tout ce qui sert à composer les tablées, à
 * toi seul ; `DELETE` : repartir de zéro (réponses des séances, signaux de soin, observations du jour ; les 5 goûts
 * restent, modifiables à part).
 */
export const MeKnownZ = z.object({
  /** « Nino s’en sert pour composer tes tablées… » */
  intro: z.string(),
  /** Les 5 goûts de sortie, une ligne chacun (vide tant qu'ils ne sont pas répondus). */
  tastes: z.array(z.string()),
  /** Ce que Nino a vu de tes soins (une ligne par trait connu) ; vide tant qu'il ne sait pas. */
  care: z.array(z.string()),
  /** Faux tant qu'il n'y a pas une semaine de soins : `careNote` le dit. */
  careKnown: z.boolean(),
  careNote: z.string().nullable(),
  /** « 12 séances ces 30 derniers jours. » */
  seances: z.string(),
});
export type MeKnown = z.infer<typeof MeKnownZ>;

export const seanceRoutes = {
  /** GET : ce que Nino sait de toi · DELETE : repartir de zéro. */
  meKnown: () => '/v1/me/known',
  /** GET : la séance du jour. */
  seance: () => '/v1/seance',
  /** POST (`SeanceAnswersBody`) : les réponses du jour. */
  seanceAnswers: () => '/v1/seance/reponses',
} as const;
