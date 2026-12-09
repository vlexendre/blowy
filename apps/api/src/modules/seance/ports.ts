/**
 * Ports de la séance du jour commune (docs/adr/0001-plans.md, Correction C2) : la séance gelée de chaque jour, et les
 * réponses des builds « Plans ». Les règles (quelle étape, quand c'est fait, combien de temps on garde) vivent dans
 * `@blowy/domain` (`seance/`).
 */
import type { Day } from '@blowy/domain';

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
}
