/** Séance du jour commune en mémoire, sur `MemoryDb` : mêmes garanties que la base (clés primaires, première écriture gagne). */
import type { CareDayCounts, Day, SeanceStreak } from '@blowy/domain';
import type { MemoryDb } from '../../../persistence/memory-db';
import type { CareDaysRepository, DailySeanceRecord, DailySeancesRepository, SeanceAnswerRecord, SeanceAnswersRepository, SeancePeopleRepository, SeanceStreaksRepository } from '../ports';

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
  async countByDay(userId: string, from: Day, to: Day): Promise<Map<Day, number>> {
    const out = new Map<Day, number>();
    for (const a of this.db.seanceAnswers.values()) if (a.userId === userId && a.day >= from && a.day <= to) out.set(a.day, (out.get(a.day) ?? 0) + 1);
    return out;
  }
  async listForUsers(userIds: readonly string[], from: Day, to: Day): Promise<SeanceAnswerRecord[]> {
    const ids = new Set(userIds);
    return [...this.db.seanceAnswers.values()].filter((a) => ids.has(a.userId) && a.day >= from && a.day <= to).map((a) => ({ ...a }));
  }
  async deleteForUser(userId: string): Promise<void> {
    for (const [k, a] of [...this.db.seanceAnswers]) if (a.userId === userId) this.db.seanceAnswers.delete(k);
  }
  async countsForQuestion(day: Day, questionId: string, city: string): Promise<Map<string, number>> {
    const out = new Map<string, number>();
    for (const a of this.db.seanceAnswers.values())
      if (a.day === day && a.questionId === questionId && a.city === city && !a.skipped && a.optionId) out.set(a.optionId, (out.get(a.optionId) ?? 0) + 1);
    return out;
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

export class MemorySeanceStreaksRepository implements SeanceStreaksRepository {
  constructor(private readonly db: MemoryDb) {}
  async find(userId: string): Promise<SeanceStreak | null> {
    const s = this.db.seanceStreaks.get(userId);
    return s ? { current: s.current, lastDay: s.lastDay } : null;
  }
  async save(userId: string, streak: SeanceStreak, at: string): Promise<void> {
    this.db.seanceStreaks.set(userId, { ...streak, updatedAt: at });
  }
}

export class MemoryCareDaysRepository implements CareDaysRepository {
  constructor(private readonly db: MemoryDb) {}
  async add(userId: string, day: Day, delta: CareDayCounts): Promise<void> {
    const k = `${userId}:${day}`;
    const prev = this.db.careDays.get(k) ?? { userId, day, feed: 0, play: 0, nap: 0, cuddle: 0, morning: 0, daytime: 0, evening: 0, ahead: 0 };
    const next = { ...prev };
    for (const key of Object.keys(delta) as (keyof CareDayCounts)[]) next[key] = prev[key] + delta[key];
    this.db.careDays.set(k, next);
  }
  async list(userId: string, from: Day, to: Day): Promise<(CareDayCounts & { day: Day })[]> {
    return [...this.db.careDays.values()].filter((c) => c.userId === userId && c.day >= from && c.day <= to).map(({ userId: _u, ...c }) => ({ ...c }));
  }
  async listForUsers(userIds: readonly string[], from: Day, to: Day): Promise<(CareDayCounts & { day: Day; userId: string })[]> {
    const ids = new Set(userIds);
    return [...this.db.careDays.values()].filter((c) => ids.has(c.userId) && c.day >= from && c.day <= to).map((c) => ({ ...c }));
  }
  async deleteForUser(userId: string): Promise<void> {
    for (const [k, c] of [...this.db.careDays]) if (c.userId === userId) this.db.careDays.delete(k);
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    let n = 0;
    for (const [k, c] of [...this.db.careDays]) {
      if (n >= limit) break;
      if (c.day < day) {
        this.db.careDays.delete(k);
        n += 1;
      }
    }
    return n;
  }
}

export class MemorySeancePeopleRepository implements SeancePeopleRepository {
  constructor(private readonly db: MemoryDb) {}
  async find(userId: string, day: Day): Promise<string[] | null> {
    const v = this.db.seancePeople.get(`${userId}:${day}`);
    return v ? [...v.people] : null;
  }
  async saveOnce(userId: string, day: Day, people: readonly string[]): Promise<string[]> {
    const k = `${userId}:${day}`;
    if (!this.db.seancePeople.has(k)) this.db.seancePeople.set(k, { userId, day, people: [...people] });
    return [...this.db.seancePeople.get(k)!.people];
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    const old = [...this.db.seancePeople.entries()].filter(([, v]) => v.day < day).slice(0, limit);
    for (const [k] of old) this.db.seancePeople.delete(k);
    return old.length;
  }
}
