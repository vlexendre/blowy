/** Séance du jour commune en mémoire, sur `MemoryDb` : mêmes garanties que la base (clés primaires, première écriture gagne). */
import type { Day } from '@blowy/domain';
import type { MemoryDb } from '../../../persistence/memory-db';
import type { DailySeanceRecord, DailySeancesRepository, SeanceAnswerRecord, SeanceAnswersRepository } from '../ports';

export class MemoryDailySeancesRepository implements DailySeancesRepository {
  constructor(private readonly db: MemoryDb) {}
  async find(day: Day): Promise<DailySeanceRecord | null> {
    const s = this.db.dailySeances.get(day);
    return s ? { ...s, questionIds: [...s.questionIds] } : null;
  }
  async freeze(seance: DailySeanceRecord): Promise<DailySeanceRecord> {
    const existing = this.db.dailySeances.get(seance.day);
    if (existing) return { ...existing, questionIds: [...existing.questionIds] };
    this.db.dailySeances.set(seance.day, { ...seance, questionIds: [...seance.questionIds] });
    return { ...seance, questionIds: [...seance.questionIds] };
  }
}

const answerKey = (a: Pick<SeanceAnswerRecord, 'userId' | 'day' | 'questionId'>): string => `${a.userId}:${a.day}:${a.questionId}`;

export class MemorySeanceAnswersRepository implements SeanceAnswersRepository {
  constructor(private readonly db: MemoryDb) {}
  async listForDay(userId: string, day: Day): Promise<SeanceAnswerRecord[]> {
    return [...this.db.seanceAnswers.values()].filter((a) => a.userId === userId && a.day === day).map((a) => ({ ...a }));
  }
  async addMissing(answers: readonly SeanceAnswerRecord[]): Promise<SeanceAnswerRecord[]> {
    const written: SeanceAnswerRecord[] = [];
    for (const a of answers) {
      if (this.db.seanceAnswers.has(answerKey(a))) continue;
      this.db.seanceAnswers.set(answerKey(a), { ...a });
      written.push({ ...a });
    }
    return written;
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    let n = 0;
    for (const [k, a] of [...this.db.seanceAnswers]) {
      if (n >= limit) break;
      if (a.day < day) {
        this.db.seanceAnswers.delete(k);
        n += 1;
      }
    }
    return n;
  }
}
