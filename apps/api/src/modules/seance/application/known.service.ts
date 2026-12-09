/**
 * Moi › « Ce que Nino sait de toi » (docs/adr/0001-plans.md, C4, règle 5) : tout ce qui sert à composer les tablées,
 * montré à la personne seule (même `a_son_heure` et `repond`, jamais dits à autrui) ; et « Repartir de zéro », qui efface
 * les réponses des séances, les signaux de soin et les observations de vision de source `daily`. Builds « Plans ».
 */
import { Inject, Injectable } from '@nestjs/common';
import { plansText } from '@blowy/content';
import type { MeKnown } from '@blowy/contract';
import { CARE_STYLE_WINDOW_DAYS, CARE_TRAITS, type Locale, addDays, careStyle } from '@blowy/domain';
import type { Env } from '../../../config/env';
import type { Clock } from '../../../shared/clock';
import { todayOf } from '../../../shared/clock';
import { DomainError } from '../../../shared/errors';
import { hasPlans } from '../../../shared/plans-build';
import { CLOCK, ENV } from '../../../shared/tokens';
import type { TasteAnswersRepository } from '../../plans/ports';
import { TASTE_ANSWERS } from '../../plans/tokens';
import { VisionRecorder } from '../../vision/application/vision-recorder';
import type { CareDaysRepository, SeanceAnswersRepository } from '../ports';
import { CARE_DAYS, SEANCE_ANSWERS } from '../tokens';

/** Ordre des 5 goûts à l'écran. */
const TASTE_ORDER = ['envie', 'table', 'quartier', 'curiosite', 'fin'] as const;
const SEANCE_WINDOW_DAYS = 30;

@Injectable()
export class KnownService {
  constructor(
    @Inject(SEANCE_ANSWERS) private readonly answers: SeanceAnswersRepository,
    @Inject(CARE_DAYS) private readonly careDays: CareDaysRepository,
    @Inject(TASTE_ANSWERS) private readonly tastes: TasteAnswersRepository,
    @Inject(VisionRecorder) private readonly vision: VisionRecorder,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async get(userId: string, locale: Locale): Promise<MeKnown> {
    if (!hasPlans(this.env.appVersions)) throw new DomainError('not_found');
    const today = todayOf(this.clock);
    const [tastes, care, days] = await Promise.all([
      this.tastes.listForUser(userId),
      this.careDays.list(userId, addDays(today, -(CARE_STYLE_WINDOW_DAYS - 1)), today),
      this.answers.countByDay(userId, addDays(today, -(SEANCE_WINDOW_DAYS - 1)), today),
    ]);
    const t = plansText.in(locale);
    const summary = t.summary as Readonly<Record<string, Readonly<Record<string, string>>>>;
    const choice = new Map(tastes.map((a) => [a.questionId, a.choice]));
    const style = careStyle(care, today);
    const careLines = CARE_TRAITS.flatMap((trait) => {
      const v = style[trait];
      const line = v ? (t.known.care as Readonly<Record<string, string>>)[v] : undefined;
      return line ? [line] : [];
    });
    const careKnown = style.rythme !== null;
    return {
      intro: t.known.intro,
      tastes: TASTE_ORDER.flatMap((q) => {
        const c = choice.get(q);
        const line = c ? summary[q]?.[c] : undefined;
        return line ? [line] : [];
      }),
      care: careLines,
      careKnown,
      careNote: careKnown ? null : t.known.notYet,
      seances: t.known.seances(days.size),
    };
  }

  /** Repartir de zéro : les 5 goûts restent (ils se changent à part). */
  async forget(userId: string, locale: Locale): Promise<MeKnown> {
    if (!hasPlans(this.env.appVersions)) throw new DomainError('not_found');
    await Promise.all([this.answers.deleteForUser(userId), this.careDays.deleteForUser(userId)]);
    await this.vision.forget(userId, 'daily');
    return this.get(userId, locale);
  }
}
