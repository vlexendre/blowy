/**
 * Ports de la séance du jour commune (docs/adr/0001-plans.md, Correction C2) : la séance gelée de chaque jour, et les
 * réponses des builds « Plans ». Les règles (quelle étape, quand c'est fait, combien de temps on garde) vivent dans
 * `@blowy/domain` (`seance/`).
 */
import type { CareDayCounts, Day, SeanceStreak } from '@blowy/domain';

/** Ligne de `daily_seances` : une fois écrite, jamais changée. */
export interface DailySeanceRecord {
  day: Day;
  stepId: string;
  questionIds: string[];
  createdAt: string;
}

export interface DailySeancesRepository {
  find(day: Day): Promise<DailySeanceRecord | null>;
  /** Gèle la séance d'un jour ; si elle l'est déjà, rien n'est écrit et la ligne existante est rendue (la première gagne). */
  freeze(seance: DailySeanceRecord): Promise<DailySeanceRecord>;
}

/** Ligne de `seance_answers`. « Je passe » : `skipped`, sans axe ni signal. */
export interface SeanceAnswerRecord {
  userId: string;
  day: Day;
  questionId: string;
  optionId: string | null;
  value: number | null;
  skipped: boolean;
  axis: string | null;
  signal: number | null;
  answeredAt: string;
  /** Ville du plan de la personne au moment de la réponse (« Aujourd’hui à Paris ») ; null ou absent : aucune. */
  city?: string | null;
}

export interface SeanceAnswersRepository {
  /** Réponses d'une personne pour un jour. */
  listForDay(userId: string, day: Day): Promise<SeanceAnswerRecord[]>;
  /**
   * Ajoute les réponses absentes ; une réponse déjà écrite (même personne, jour, question) ne change pas. Rend les lignes
   * réellement écrites (deux envois concurrents : chacune n'est rendue qu'une fois).
   */
  addMissing(answers: readonly SeanceAnswerRecord[]): Promise<SeanceAnswerRecord[]>;
  /** Ménage : réponses des jours avant `day`. Rend le nombre supprimé. */
  purgeBefore(day: Day, limit: number): Promise<number>;
  /** Nombre de réponses (« je passe » compris) par jour, du jour `from` au jour `to` compris. */
  countByDay(userId: string, from: Day, to: Day): Promise<Map<Day, number>>;
  /** Réponses de plusieurs personnes, du jour `from` au jour `to` compris (composition des tablées). */
  listForUsers(userIds: readonly string[], from: Day, to: Day): Promise<SeanceAnswerRecord[]>;
  /** Réponses du jour à une question, par option, dans une ville (hors « je passe ») : des comptes, jamais des personnes. */
  countsForQuestion(day: Day, questionId: string, city: string): Promise<Map<string, number>>;
  /** « Repartir de zéro » : toutes les réponses d'une personne. */
  deleteForUser(userId: string): Promise<void>;
}

/** Série sobre (C1 bis) : une ligne par personne. */
export interface SeanceStreaksRepository {
  find(userId: string): Promise<SeanceStreak | null>;
  save(userId: string, streak: SeanceStreak, at: string): Promise<void>;
}

/** « Ta personne du jour » figée pour la journée (D11) : qui a été choisi à la fin de la séance. */
export interface SeancePeopleRepository {
  find(userId: string, day: Day): Promise<string[] | null>;
  /** Écrit le choix s'il n'existe pas encore ; rend le choix retenu (le premier écrit gagne). */
  saveOnce(userId: string, day: Day, people: readonly string[], at: string): Promise<string[]>;
  /** Ménage. Rend le nombre supprimé. */
  purgeBefore(day: Day, limit: number): Promise<number>;
}

/** Signaux de soin (C3) : un compte par personne et par jour. */
export interface CareDaysRepository {
  /** Ajoute un geste au compte du jour (sans course entre deux soins). */
  add(userId: string, day: Day, delta: CareDayCounts): Promise<void>;
  /** Comptes d'une personne, du jour `from` au jour `to` compris. */
  list(userId: string, from: Day, to: Day): Promise<(CareDayCounts & { day: Day })[]>;
  /** Ménage à 35 jours. Rend le nombre supprimé. */
  purgeBefore(day: Day, limit: number): Promise<number>;
  /** Comptes de plusieurs personnes, du jour `from` au jour `to` compris. */
  listForUsers(userIds: readonly string[], from: Day, to: Day): Promise<(CareDayCounts & { day: Day; userId: string })[]>;
  /** « Repartir de zéro ». */
  deleteForUser(userId: string): Promise<void>;
}
