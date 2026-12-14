/**
 * La séance du jour commune (docs/adr/0001-plans.md, Correction C2) : `GetDailySeance` et `AnswerDailySeance`. La même
 * étape, les mêmes 5 questions, dans le même ordre, pour tout le monde ; gelée dans `daily_seances` la veille (minuteur)
 * ou à la première lecture. « Je passe » ne compte pour rien. Chaque réponse alimente la vision (source `daily`), et la
 * fin de séance tend un plan de ce soir (`PlansUseCases.tonight`).
 */
import { Inject, Injectable } from '@nestjs/common';
import { plansText, cheminText } from '@blowy/content';
import type { DailySeance, SeanceAnswersBody, SeanceResult } from '@blowy/contract';
import {
  type Day,
  type Locale,
  type VisionAxis,
  type VisionSignal,
  answerValue,
  dayOf,
  revelationOf,
  seanceComplete,
  NO_SEANCE_STREAK,
  SEANCE_SIZE,
  seanceCityShare,
  addDays,
  mondayOf,
  seanceOfDay,
  seanceStreak,
  seanceStreakToday,
  seanceSteps,
  seanceWeek,
  seanceWeeks,
  type SeanceDayState,
  entitlements, axisConfidences } from '@blowy/domain';
import type { Env } from '../../../config/env';
import type { Clock } from '../../../shared/clock';
import type { ClientAppInfo } from '../../../shared/client-app';
import { DomainError } from '../../../shared/errors';
import { hasPlans } from '../../../shared/plans-build';
import { seedOf } from '../../../shared/seed';
import { CLOCK, ENV, PETS, PROFILES } from '../../../shared/tokens';
import { CheminContentService, renderCheminQuestion, toDomainQuestion } from '../../chemin/application/chemin-content';
import { PersonOfDayService } from '../../chemin/application/person-of-day';
import { hasPlus } from '../../me/application/plus';
import { inLocale } from '../../chemin/ports';
import type { ProfilesRepository } from '../../me/ports';
import type { PetsRepository } from '../../pets/ports';
import { PlansUseCases } from '../../plans/application/plans.usecases';
import { VisionRecorder } from '../../vision/application/vision-recorder';
import type { DailySeanceRecord, DailySeancesRepository, SeanceAnswerRecord, SeanceAnswersRepository, SeancePeopleRepository, SeanceStreaksRepository } from '../ports';
import { DAILY_SEANCES, SEANCE_ANSWERS, SEANCE_PEOPLE, SEANCE_STREAKS } from '../tokens';
import { Stars } from '../../stars/application/stars.service';

@Injectable()
export class SeanceService {
  constructor(
    @Inject(DAILY_SEANCES) private readonly seances: DailySeancesRepository,
    @Inject(SEANCE_ANSWERS) private readonly answers: SeanceAnswersRepository,
    @Inject(SEANCE_STREAKS) private readonly streaks: SeanceStreaksRepository,
    @Inject(CheminContentService) private readonly content: CheminContentService,
    @Inject(VisionRecorder) private readonly vision: VisionRecorder,
    @Inject(PlansUseCases) private readonly plans: PlansUseCases,
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(PETS) private readonly pets: PetsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: Env,
    @Inject(PersonOfDayService) private readonly personOfDay: PersonOfDayService,
    @Inject(Stars) private readonly stars: Stars,
    @Inject(SEANCE_PEOPLE) private readonly people$: SeancePeopleRepository,
  ) {}

  today(): Day {
    return dayOf(this.clock.now());
  }

  /** La séance gelée d'un jour ; écrite à la première lecture si le minuteur ne l'a pas encore fait. Null : rien à servir. */
  async frozen(day: Day): Promise<DailySeanceRecord | null> {
    const existing = await this.seances.find(day);
    if (existing) return existing;
    const live = await this.content.live();
    const step = seanceOfDay(seanceSteps(live.catalogue), day);
    if (!step) return null;
    return this.seances.freeze({ day, stepId: step.stepId, questionIds: [...step.questionIds], createdAt: this.clock.now().toISOString() });
  }

  private assertPlansBuild(client: ClientAppInfo): void {
    if (!hasPlans(this.env.appVersions, client)) throw new DomainError('not_found');
  }

  async get(userId: string, locale: Locale, client: ClientAppInfo): Promise<DailySeance> {
    this.assertPlansBuild(client);
    const [profile, pet] = await Promise.all([this.profiles.findById(userId), this.pets.findByOwner(userId)]);
    if (!profile || !pet) throw new DomainError('not_onboarded');
    const day = this.today();
    const [seance, live, mine] = await Promise.all([this.frozen(day), this.content.live(), this.answers.listForDay(userId, day)]);
    const mascot = this.env.mascots[pet.species] ?? null;
    const t = cheminText.in(locale).session;
    const intro = (t.intro[seedOf('seance-intro', day) % t.intro.length] ?? t.intro[0]!)(pet.name);
    const streak = await this.streakView(userId, day, dayOf(new Date(profile.createdAt)));
    if (!seance) return { day, state: 'todo', title: '', intro, questions: [], mascot, streak };
    const step = live.steps.get(seance.stepId);
    const caps = { build: client.build, formats: null };
    const questions = seance.questionIds.flatMap((id) => {
      const q = live.questions.get(id);
      return q ? [renderCheminQuestion(q, toDomainQuestion(q).format, false, locale, caps)] : [];
    });
    const done = seanceComplete(seance.questionIds, mine);
    return {
      day,
      state: done ? 'done' : 'todo',
      title: step ? inLocale(step.texts, locale).title : '',
      intro,
      questions: questions.slice(0, 5),
      mascot,
      streak,
      // D11 : la fin de séance relisible (personnes du jour figées, aucun coucou compté).
      ...(done ? { result: await this.result(userId, day, mine, true, locale) } : {}),
    };
  }

  async answer(userId: string, body: SeanceAnswersBody, locale: Locale, client: ClientAppInfo): Promise<SeanceResult> {
    this.assertPlansBuild(client);
    if (!(await this.profiles.findById(userId))) throw new DomainError('not_onboarded');
    const day = this.today();
    // La séance d'hier ne se rattrape pas (la même pour tout le monde, le jour même).
    if (body.day !== day) throw new DomainError('conflict');
    const seance = await this.frozen(day);
    if (!seance) throw new DomainError('not_found');
    const existing = await this.answers.listForDay(userId, day);
    if (seanceComplete(seance.questionIds, existing)) return this.result(userId, day, existing, true, locale);

    const given = new Map(body.answers.map((a) => [a.questionId, a]));
    if (given.size !== body.answers.length || given.size !== seance.questionIds.length || !seance.questionIds.every((id) => given.has(id)))
      throw new DomainError('invalid');
    const live = await this.content.live();
    const at = this.clock.now().toISOString();
    // La ville seulement (« Aujourd’hui à Paris ») : ni zone, ni position.
    const city = (await this.plans.cityOf(userId, locale))?.id ?? null;
    const rows: SeanceAnswerRecord[] = [];
    for (const id of seance.questionIds) {
      const a = given.get(id)!;
      const content = live.questions.get(id);
      if (!content) throw new DomainError('invalid');
      if (a.skipped) {
        if (a.optionId !== undefined || a.value !== undefined) throw new DomainError('invalid');
        rows.push({ userId, day, questionId: id, optionId: null, value: null, skipped: true, axis: null, signal: null, answeredAt: at, city });
        continue;
      }
      const question = toDomainQuestion(content);
      const signal = answerValue(question, { optionId: a.optionId ?? null, value: a.value ?? null });
      if (signal === null) throw new DomainError('invalid');
      rows.push({ userId, day, questionId: id, optionId: a.optionId ?? null, value: a.value ?? null, skipped: false, axis: question.axis, signal, answeredAt: at, city });
    }
    // Une réponse déjà écrite (envoi précédent interrompu) ne change pas : on n'ajoute que les manquantes.
    const known = new Set(existing.map((r) => r.questionId));
    const fresh = rows.filter((r) => !known.has(r.questionId));
    const before = axisConfidences(await this.vision.profileOf(userId));
    const written = await this.answers.addMissing(fresh);
    // Série sobre : un jour compte quand la séance est faite (écrite par ce passage seulement).
    if (written.length > 0 && seanceComplete(seance.questionIds, await this.answers.listForDay(userId, day))) {
      await this.streaks.save(userId, seanceStreak((await this.streaks.find(userId)) ?? NO_SEANCE_STREAK, day), at);
    }
    // Seules les lignes réellement écrites alimentent la vision (deux envois concurrents ne comptent pas double).
    await this.vision.record(
      userId,
      written.flatMap((r): VisionSignal[] => (r.axis && r.signal !== null ? [{ axis: r.axis as VisionAxis, value: r.signal, source: 'daily', at }] : [])),
    );
    // W-B5b : les étoiles de ces réponses (« je passe » exclu) et la vision avant / après.
    const after = axisConfidences(await this.vision.profileOf(userId));
    const result = await this.result(userId, day, await this.answers.listForDay(userId, day), false, locale);
    // Étoiles : 3 par réponse réellement écrite (clé `seance:<jour>:<question>`, écrite une fois).
    const starsEarned = await this.stars.seance(userId, day, written.filter((r) => !r.skipped).map((r) => r.questionId));
    return { ...result, starsEarned, vision: { before, after } };
  }

  /**
   * La série et sa semaine (lundi → dimanche). Un jour de la semaine est fait quand toutes ses questions ont une
   * réponse ou un « je passe » (5, ou moins si la séance de ce jour en avait moins).
   */
  private async streakView(userId: string, today: Day, since: Day | null = null): Promise<{ current: number; week: boolean[]; weeks: { monday: Day; days: SeanceDayState[] }[] }> {
    const monday = mondayOf(today);
    // Trois semaines (D12) : du lundi d'il y a deux semaines au dimanche de celle-ci.
    const [s, counts] = await Promise.all([this.streaks.find(userId), this.answers.countByDay(userId, addDays(monday, -14), addDays(monday, 6))]);
    const done = new Set<Day>();
    for (const [day, n] of counts) {
      const frozen = await this.seances.find(day);
      if (n >= Math.min(SEANCE_SIZE, frozen?.questionIds.length ?? SEANCE_SIZE)) done.add(day);
    }
    return { current: seanceStreakToday(s ?? NO_SEANCE_STREAK, today), week: seanceWeek(done, today), weeks: seanceWeeks(done, today, 3, since) };
  }

  /** Ce que le minimoa a retenu (rien si tout a été passé), le plan de ce soir, mon plan confirmé de ce soir. */
  private async result(userId: string, day: Day, rows: readonly SeanceAnswerRecord[], alreadyRecorded: boolean, locale: Locale): Promise<SeanceResult> {
    const counted = rows.flatMap((r) => (!r.skipped && r.axis && r.signal !== null ? [{ axis: r.axis as VisionAxis, value: r.signal }] : []));
    const rev = revelationOf(counted);
    const [{ tonight, mine }, todayIn, people] = await Promise.all([this.plans.tonight(userId, locale), this.todayIn(userId, day, rows, locale), this.people(userId, day, rows, locale)]);
    return {
      day,
      alreadyRecorded,
      learned: rev ? cheminText.in(locale).revelation.axes[rev.axis][rev.side] : null,
      tonight,
      mine,
      todayIn,
      people: people.people,
      peopleEmpty: people.empty,
    };
  }

  /**
   * « Ta personne du jour », en plus du plan (fondateur, 9/12 : le cœur historique) : les présentations du jour qui ont
   * répondu comme moi à la séance commune, aujourd'hui (une, ou trois avec Minimoa+). Même règle que Ton chemin.
   */
  private async people(userId: string, day: Day, rows: readonly SeanceAnswerRecord[], locale: Locale): Promise<Awaited<ReturnType<PersonOfDayService['pick']>>> {
    const [profile, pet, live, snapshot, frozen] = await Promise.all([
      this.profiles.findById(userId),
      this.pets.findByOwner(userId),
      this.content.live(),
      this.vision.current(userId),
      this.people$.find(userId, day),
    ]);
    const session = rows.flatMap((r) => {
      const content = r.skipped ? undefined : live.questions.get(r.questionId);
      return content ? [{ question: toDomainQuestion(content), answer: { optionId: r.optionId, value: r.value } }] : [];
    });
    const picked = await this.personOfDay.pick({
      ...(frozen ? { only: frozen } : {}),
      userId,
      locale,
      minimoa: pet?.name ?? 'Nino',
      session,
      live,
      vision: snapshot.profile,
      count: entitlements(!!profile && hasPlus(profile, this.clock.now())).peopleOfDay,
      // Leurs réponses du jour à la même séance (« je passe » exclu).
      answersOf: async (ids, questionIds) =>
        (await this.answers.listForUsers(ids, day, day))
          .filter((a) => !a.skipped && questionIds.includes(a.questionId))
          .map((a) => ({ userId: a.userId, questionId: a.questionId, optionId: a.optionId, value: a.value })),
    });
    if (frozen) return picked;
    // Figé pour la journée (D11) : le premier choix écrit gagne ; relu tel quel ensuite.
    const kept = await this.people$.saveOnce(userId, day, picked.people.map((p) => p.suggestion.user.id), this.clock.now().toISOString());
    const same = kept.length === picked.people.length && kept.every((id, k) => picked.people[k]?.suggestion.user.id === id);
    return same ? picked : this.people(userId, day, rows, locale);
  }

  /**
   * « Aujourd’hui à Paris » : pour la première de mes réponses à choix (dans l'ordre de la séance) qui passe les seuils,
   * la part réelle de ma ville qui a répondu pareil (arrondie vers le bas). Rien sous 50 réponses ou 10 pareilles.
   */
  private async todayIn(userId: string, day: Day, rows: readonly SeanceAnswerRecord[], locale: Locale): Promise<{ city: string; line: string } | null> {
    const city = await this.plans.cityOf(userId, locale);
    if (!city) return null;
    const live = await this.content.live();
    for (const r of rows) {
      if (r.skipped || !r.optionId) continue;
      const counts = await this.answers.countsForQuestion(day, r.questionId, city.id);
      const total = [...counts.values()].reduce((n, x) => n + x, 0);
      const pct = seanceCityShare(total, counts.get(r.optionId) ?? 0);
      const q = live.questions.get(r.questionId);
      if (pct === null || !q) continue;
      return { city: city.name, line: plansText.in(locale).todayIn(city.name, pct, inLocale(q.texts, locale).text) };
    }
    return null;
  }
}
