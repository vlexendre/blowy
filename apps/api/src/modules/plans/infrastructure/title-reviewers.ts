/**
 * Relecture des titres après coup (ADR 0001 §5, 3) : un adaptateur réel (passerelle d'IA, fonction `moderation`, petit
 * modèle ; un titre est public, aucun accord de lecture n'est en jeu) et un adaptateur mémoire, réglable par les tests.
 */
import { planTitleModerationPrompt, planTitleModerationSystem } from '@blowy/content';
import { type PlanTitleVerdict, parsePlanTitleVerdict } from '@blowy/domain';
import type { AiGateway } from '../../../integrations/ai/ai-gateway';
import type { PlanTitleReviewer } from '../ports';

export class AiPlanTitleReviewer implements PlanTitleReviewer {
  constructor(private readonly ai: AiGateway) {}

  async review(input: { userId: string; title: string; locale: string }): Promise<PlanTitleVerdict | null> {
    const result = await this.ai.complete({
      feature: 'moderation',
      userId: input.userId,
      system: planTitleModerationSystem,
      prompt: planTitleModerationPrompt(input.title),
      maxTokens: 4,
      tier: 'small',
      locale: input.locale,
    });
    return result.ok ? parsePlanTitleVerdict(result.text) : null;
  }
}

/** Mémoire : « OK » par défaut ; un test fixe le verdict d'un titre, ou coupe la relecture (`null`). */
export class MemoryPlanTitleReviewer implements PlanTitleReviewer {
  readonly verdicts = new Map<string, PlanTitleVerdict | null>();
  /** Titres relus (dans l'ordre). */
  readonly seen: string[] = [];

  async review(input: { userId: string; title: string; locale: string }): Promise<PlanTitleVerdict | null> {
    this.seen.push(input.title);
    return this.verdicts.has(input.title) ? (this.verdicts.get(input.title) ?? null) : { verdict: 'ok' };
  }
}
