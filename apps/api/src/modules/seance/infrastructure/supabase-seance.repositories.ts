/** Séance du jour commune sur Supabase (migration 20261209100000_seance_commune). */
import type { CareDayCounts, Day, SeanceStreak } from '@blowy/domain';
import type { Database, Db } from '../../../persistence/database.types';
import { check, iso, readAll } from '../../../persistence/supabase';
import type { CareDaysRepository, DailySeanceRecord, DailySeancesRepository, SeanceAnswerRecord, SeanceAnswersRepository, SeancePeopleRepository, SeanceStreaksRepository } from '../ports';

type Tables = Database['public']['Tables'];
/** Taille des lots d'un `in (…)` (longueur de l'adresse de PostgREST). */
const IN_CHUNK = 200;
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
  city: r.city ?? null,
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
        city: a.city ?? null,
      })),
      { onConflict: 'user_id,day,question_id', ignoreDuplicates: true },
    ).select('*');
    check(error, 'seance_answers.addMissing');
    // `on conflict do nothing … returning` : seules les lignes insérées reviennent.
    return (data ?? []).map(answerFromRow);
  }
  async countByDay(userId: string, from: Day, to: Day): Promise<Map<Day, number>> {
    const { data, error } = await this.table.select('day').eq('user_id', userId).gte('day', from).lte('day', to);
    check(error, 'seance_answers.countByDay');
    const out = new Map<Day, number>();
    for (const r of data ?? []) out.set(r.day, (out.get(r.day) ?? 0) + 1);
    return out;
  }
  async listForUsers(userIds: readonly string[], from: Day, to: Day): Promise<SeanceAnswerRecord[]> {
    const out: SeanceAnswerRecord[] = [];
    const ids = [...new Set(userIds)];
    for (let i = 0; i < ids.length; i += IN_CHUNK) {
      const part = ids.slice(i, i + IN_CHUNK);
      const rows = await readAll(
        (a, b) => this.table.select('*').in('user_id', part).gte('day', from).lte('day', to).order('user_id').order('day').order('question_id').range(a, b),
        'seance_answers.listForUsers',
      );
      out.push(...rows.map(answerFromRow));
    }
    return out;
  }
  async deleteForUser(userId: string): Promise<void> {
    const { error } = await this.table.delete().eq('user_id', userId);
    check(error, 'seance_answers.deleteForUser');
  }
  async countsForQuestion(day: Day, questionId: string, city: string): Promise<Map<string, number>> {
    const { data, error } = await this.client.rpc('seance_answer_counts', { p_day: day, p_question: questionId, p_city: city });
    check(error, 'seance_answer_counts');
    const out = new Map<string, number>();
    if (data && typeof data === 'object' && !Array.isArray(data)) for (const [k, v] of Object.entries(data)) if (typeof v === 'number') out.set(k, v);
    return out;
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

export class SupabaseSeanceStreaksRepository implements SeanceStreaksRepository {
  constructor(private readonly client: Db) {}
  async find(userId: string): Promise<SeanceStreak | null> {
    const { data, error } = await this.client.from('seance_streaks').select('*').eq('user_id', userId).maybeSingle();
    check(error, 'seance_streaks.find');
    return data ? { current: data.current, lastDay: data.last_day } : null;
  }
  async save(userId: string, s: SeanceStreak, at: string): Promise<void> {
    const { error } = await this.client.from('seance_streaks').upsert({ user_id: userId, current: s.current, last_day: s.lastDay, updated_at: at }, { onConflict: 'user_id' });
    check(error, 'seance_streaks.save');
  }
}

export class SupabaseCareDaysRepository implements CareDaysRepository {
  constructor(private readonly client: Db) {}
  async add(userId: string, day: Day, d: CareDayCounts): Promise<void> {
    const { error } = await this.client.rpc('care_day_add', {
      p_user: userId,
      p_day: day,
      p_feed: d.feed,
      p_play: d.play,
      p_nap: d.nap,
      p_cuddle: d.cuddle,
      p_morning: d.morning,
      p_daytime: d.daytime,
      p_evening: d.evening,
      p_ahead: d.ahead,
    });
    check(error, 'care_day_add');
  }
  async list(userId: string, from: Day, to: Day): Promise<(CareDayCounts & { day: Day })[]> {
    const { data, error } = await this.client.from('care_days').select('*').eq('user_id', userId).gte('day', from).lte('day', to);
    check(error, 'care_days.list');
    return (data ?? []).map(({ user_id: _u, ...c }) => c);
  }
  async listForUsers(userIds: readonly string[], from: Day, to: Day): Promise<(CareDayCounts & { day: Day; userId: string })[]> {
    const out: (CareDayCounts & { day: Day; userId: string })[] = [];
    const ids = [...new Set(userIds)];
    for (let i = 0; i < ids.length; i += IN_CHUNK) {
      const part = ids.slice(i, i + IN_CHUNK);
      const rows = await readAll((a, b) => this.client.from('care_days').select('*').in('user_id', part).gte('day', from).lte('day', to).order('user_id').order('day').range(a, b), 'care_days.listForUsers');
      out.push(...rows.map(({ user_id, ...c }) => ({ ...c, userId: user_id })));
    }
    return out;
  }
  async deleteForUser(userId: string): Promise<void> {
    const { error } = await this.client.from('care_days').delete().eq('user_id', userId);
    check(error, 'care_days.deleteForUser');
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    const { data, error } = await this.client.from('care_days').select('user_id, day').lt('day', day).limit(limit);
    check(error, 'care_days.purgeBefore (lecture)');
    let n = 0;
    for (const d of [...new Set((data ?? []).map((r) => r.day))]) {
      const del = await this.client.from('care_days').delete().eq('day', d).select('user_id');
      check(del.error, 'care_days.purgeBefore');
      n += del.data?.length ?? 0;
    }
    return n;
  }
}

export class SupabaseSeancePeopleRepository implements SeancePeopleRepository {
  constructor(private readonly client: Db) {}
  async find(userId: string, day: Day): Promise<string[] | null> {
    const { data, error } = await this.client.from('seance_people').select('people').eq('user_id', userId).eq('day', day).maybeSingle();
    check(error, 'seance_people.find');
    return data ? [...data.people] : null;
  }
  async saveOnce(userId: string, day: Day, people: readonly string[], at: string): Promise<string[]> {
    const { error } = await this.client.from('seance_people').upsert({ user_id: userId, day, people: [...people], created_at: at }, { onConflict: 'user_id,day', ignoreDuplicates: true });
    check(error, 'seance_people.saveOnce');
    return (await this.find(userId, day)) ?? [...people];
  }
  async purgeBefore(day: Day, limit: number): Promise<number> {
    const { data, error } = await this.client.from('seance_people').select('user_id, day').lt('day', day).order('day').limit(limit);
    check(error, 'seance_people.purgeBefore (lecture)');
    let n = 0;
    for (const r of data ?? []) {
      const del = await this.client.from('seance_people').delete().eq('user_id', r.user_id).eq('day', r.day).select('user_id');
      check(del.error, 'seance_people.purgeBefore');
      n += del.data?.length ?? 0;
    }
    return n;
  }
}
