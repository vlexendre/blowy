/**
 * La séance du jour commune (docs/adr/0001-plans.md, Correction C2) : `GET /v1/seance`, `POST /v1/seance/reponses`.
 * Tout par ajout : routes et schémas neufs ; les formes de question et d'option sont celles du chemin (pas recopiées).
 * Les anciennes builds gardent `/v1/chemin`.
 */
import { z } from 'zod';
import { CheminQuestionZ, MascotZ } from './chemin';
import { MyPlanZ, PlanCardZ } from './plans';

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
  streak: z.object({ current: z.number().int().min(0), week: z.array(z.boolean()).length(7) }).optional(),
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
});
export type SeanceResult = z.infer<typeof SeanceResultZ>;

export const seanceRoutes = {
  /** GET : la séance du jour. */
  seance: () => '/v1/seance',
  /** POST (`SeanceAnswersBody`) : les réponses du jour. */
  seanceAnswers: () => '/v1/seance/reponses',
} as const;
