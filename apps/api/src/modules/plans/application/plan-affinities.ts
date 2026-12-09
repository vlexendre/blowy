/**
 * Ce que le minimoa sait pour composer les tablées (docs/adr/0001-plans.md, C3 et C4), chargé en lot : réponses aux
 * séances communes des 30 derniers jours, signaux de soin de 28 jours, goûts de sortie. Les règles sont dans le domaine
 * (`careStyle`, `pairAffinity`, `planTerms`, `tableStoryFacts`) ; ici, rien que la lecture.
 */
import { Inject, Injectable } from '@nestjs/common';
import {
  AFFINITY_ANSWER_DAYS,
  type AffinityAnswer,
  CARE_STYLE_WINDOW_DAYS,
  type CareStyle,
  type Day,
  addDays,
  answerTag,
  careStyle,
  pairAffinity,
} from '@blowy/domain';
import { CheminContentService, toDomainQuestion } from '../../chemin/application/chemin-content';
import type { CareDaysRepository, SeanceAnswersRepository } from '../../seance/ports';
import { CARE_DAYS, SEANCE_ANSWERS } from '../../seance/tokens';
import { PlansCore } from './plans-core';

export interface KnownPerson {
  answers: AffinityAnswer[];
  care: CareStyle;
  tastes: Record<string, string>;
}

/** Cache court par personne (revue globale, `GET /v1/plans`) : une ville entière se relit au plus toutes les minutes. */
const CACHE_MS = 60_000;
const CACHE_MAX = 5_000;

@Injectable()
export class PlanAffinities {
  private readonly cache = new Map<string, { at: number; day: Day; known: KnownPerson }>();

  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(SEANCE_ANSWERS) private readonly answers: SeanceAnswersRepository,
    @Inject(CARE_DAYS) private readonly careDays: CareDaysRepository,
    @Inject(CheminContentService) private readonly content: CheminContentService,
  ) {}

  /** Réponses, soins et goûts de chacun, relus (une personne sans rien a des listes vides et des traits inconnus). */
  async load(userIds: readonly string[], today: Day = this.core.today()): Promise<Map<string, KnownPerson>> {
    return this.read(userIds, today);
  }

  /**
   * Comme `load`, avec un cache court (une minute, borné) pour les autres : le Quartier (`GET /v1/plans`) relit toute une
   * ville. Les personnes de `fresh` (qui regarde) sont toujours relues : ses propres réponses comptent tout de suite.
   */
  async loadCached(userIds: readonly string[], fresh: readonly string[], today: Day = this.core.today()): Promise<Map<string, KnownPerson>> {
    const now = this.core.now().getTime();
    const out = new Map<string, KnownPerson>();
    const missing: string[] = [];
    for (const id of new Set(userIds)) {
      const hit = fresh.includes(id) ? undefined : this.cache.get(id);
      if (hit && hit.day === today && now - hit.at < CACHE_MS) out.set(id, hit.known);
      else missing.push(id);
    }
    for (const [id, known] of await this.read(missing, today)) {
      out.set(id, known);
      this.cache.delete(id);
      this.cache.set(id, { at: now, day: today, known });
    }
    // Borné : les plus anciennes entrées sortent d'abord.
    for (const key of this.cache.keys()) {
      if (this.cache.size <= CACHE_MAX) break;
      this.cache.delete(key);
    }
    return out;
  }

  /** Réponses, soins et goûts de chacun (une personne sans rien a des listes vides et des traits inconnus). */
  private async read(userIds: readonly string[], today: Day): Promise<Map<string, KnownPerson>> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return new Map();
    const [answers, care, tastes] = await Promise.all([
      this.answers.listForUsers(ids, addDays(today, -(AFFINITY_ANSWER_DAYS - 1)), today),
      this.careDays.listForUsers(ids, addDays(today, -(CARE_STYLE_WINDOW_DAYS - 1)), today),
      this.core.tastes.listForUsers(ids),
    ]);
    return new Map(
      ids.map((id) => [
        id,
        {
          answers: answers.filter((a) => a.userId === id).map((a) => ({ day: a.day, questionId: a.questionId, optionId: a.optionId, value: a.value, skipped: a.skipped })),
          care: careStyle(
            care.filter((c) => c.userId === id),
            today,
          ),
          tastes: Object.fromEntries(tastes.filter((t) => t.userId === id).map((t) => [t.questionId, t.choice])),
        },
      ]),
    );
  }

  /** Affinité moyenne (0 à 100) de `viewerId` avec des personnes ; null s'il n'y a personne d'autre. */
  meanAffinity(known: ReadonlyMap<string, KnownPerson>, viewerId: string, others: readonly string[], today: Day): number | null {
    const me = known.get(viewerId);
    const list = others.filter((id) => id !== viewerId).flatMap((id) => (known.get(id) ? [known.get(id)!] : []));
    if (!me || list.length === 0) return null;
    return list.reduce((n, o) => n + pairAffinity(me, o, today).score, 0) / list.length;
  }

  /** Traits lisibles des réponses (catalogue : `tag` de l'option choisie), avec leur jour. */
  async tagsOf(answers: readonly AffinityAnswer[]): Promise<{ day: Day; tag: string }[]> {
    if (answers.length === 0) return [];
    const live = await this.content.live();
    return answers.flatMap((a) => {
      const q = live.questions.get(a.questionId);
      if (!q || a.skipped) return [];
      const tag = answerTag(toDomainQuestion(q), { optionId: a.optionId, value: a.value });
      return tag ? [{ day: a.day, tag }] : [];
    });
  }
}
