/** Séance du jour commune sur Supabase (migration 20261209100000_seance_commune). */
import type { Day } from '@blowy/domain';
import type { Database, Db } from '../../../persistence/database.types';
import { check, iso } from '../../../persistence/supabase';
import type { DailySeanceRecord, DailySeancesRepository, SeanceAnswerRecord, SeanceAnswersRepository } from '../ports';

type Tables = Database['public']['Tables'];
type SeanceRow = Tables['daily_seances']['Row'];
type AnswerRow = Tables['seance_answers']['Row'];

const seanceFromRow = (r: SeanceRow): DailySeanceRecord => ({ day: r.day, stepId: r.step_id, questionIds: [...r.question_ids], createdAt: iso(r.created_at) });
const answerFromRow = (r: AnswerRow): SeanceAnswerRecord => ({
  userId: r.user_id,
  day: r.day,
  questionId: r.question_id,
  optionId: r.option_id,
  value: r.value,
  skipped: r.skipped,
  axis: r.axis,
  signal: r.signal,
  answeredAt: iso(r.answered_at),
});

export class SupabaseDailySeancesRepository implements DailySeancesRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('daily_seances');
  }
  async find(day: Day): Promise<DailySeanceRecord | null> {
    const { data, error } = await this.table.select('*').eq('day', day).maybeSingle();
    check(error, 'daily_seances.find');
    return data ? seanceFromRow(data) : null;
  }
  async freeze(s: DailySeanceRecord): Promise<DailySeanceRecord> {
    const { error } = await this.table.upsert(
      { day: s.day, step_id: s.stepId, question_ids: [...s.questionIds], created_at: s.createdAt },
      { onConflict: 'day', ignoreDuplicates: true },
    );
    check(error, 'daily_seances.freeze');
    return (await this.find(s.day)) ?? s;
  }
}

export class SupabaseSeanceAnswersRepository implements SeanceAnswersRepository {
  constructor(private readonly client: Db) {}
  private get table() {
    return this.client.from('seance_answers');
  }
  async listForDay(userId: string, day: Day): Promise<SeanceAnswerRecord[]> {
    const { data, error } = await this.table.select('*').eq('user_id', userId).eq('day', day);
    check(error, 'seance_answers.listForDay');
    return (data ?? []).map(answerFromRow);
  }
  async addMissing(answers: readonly SeanceAnswerRecord[]): Promise<SeanceAnswerRecord[]> {
    if (answers.length === 0) return [];
    const { data, error } = await this.table.upsert(
      answers.map((a) => ({
        user_id: a.userId,
        day: a.day,
        question_id: a.questionId,
        option_id: a.optionId,
        value: a.value,
        skipped: a.skipped,
        axis: a.axis,
        signal: a.signal,
        answered_at: a.answeredAt,
      })),
      { onConflict: 'user_id,day,question_id', ignoreDuplicates: true },
    ).select('*');
    check(error, 'seance_answers.addMissing');
    // `on conflict do nothing … returning` : seules les lignes insérées reviennent.
    return (data ?? []).map(answerFromRow);
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    // Par paquets : on lit des clés anciennes, puis on les supprime (pas de `delete … limit` côté PostgREST).
    const { data, error } = await this.table.select('user_id, day, question_id').lt('day', day).limit(limit);
    check(error, 'seance_answers.purgeBefore (lecture)');
    const rows = data ?? [];
    const days = [...new Set(rows.map((r) => r.day))];
    let n = 0;
    for (const d of days) {
      const users = [...new Set(rows.filter((r) => r.day === d).map((r) => r.user_id))];
      const del = await this.table.delete().eq('day', d).in('user_id', users).select('user_id');
      check(del.error, 'seance_answers.purgeBefore');
      n += del.data?.length ?? 0;
    }
    return n;
  }
}
