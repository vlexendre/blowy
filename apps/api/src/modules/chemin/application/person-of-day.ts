/**
 * « Ta personne du jour » (docs/CHEMIN.md, ADR 0001 C1–C2) : parmi les présentations du jour (`ListEncounters`, déjà
 * filtrées par l'appariement et l'Audience : bloqués, suspendus, discrets, déjà liés), celles qui ont répondu comme
 * moi aux mêmes questions. Une seule règle pour Ton chemin (anciennes builds) et la séance commune (builds « Plans ») ;
 * seule la source des réponses de l'autre change. Ses réponses ne sont jamais rendues : des traits partagés et une
 * question pour lancer la conversation. Aucun coucou n'est compté ici (`record: false`).
 */
import { Inject, Injectable } from '@nestjs/common';
import { cheminText } from '@blowy/content';
import type { CheminPerson, CheminResult } from '@blowy/contract';
import { type CheminAnswerInput, type CheminQuestion, type Locale, type VisionProfile, isMatchable, pickPersonOfDay } from '@blowy/domain';
import { seedOf } from '../../../shared/seed';
import { ListEncounters } from '../../encounters/application/list-encounters.usecase';
import { toEncountersDto } from '../../encounters/interface/encounters.presenter';
import { AvatarBlurs } from '../../me/application/avatar-blurs';
import type { PlacesRepository } from '../../vision/ports';
import { PLACES } from '../../vision/tokens';
import { inLocale } from '../ports';
import type { LiveContent } from './chemin-content';

/** Réponse de quelqu'un à une question de la séance (sans « je passe »). */
export interface TheirAnswer {
  userId: string;
  questionId: string;
  optionId: string | null;
  value: number | null;
}

export interface PersonOfDayInput {
  userId: string;
  locale: Locale;
  /** Nom de mon minimoa (« Nino te présente… »). */
  minimoa: string;
  session: readonly { question: CheminQuestion; answer: Pick<CheminAnswerInput, 'optionId' | 'value'> }[];
  live: LiveContent;
  vision: VisionProfile;
  /** Combien de personnes au plus (`entitlements(plus).peopleOfDay` : 1, ou 3 avec Minimoa+). */
  count: number;
  /** Réponses des candidats aux questions de la séance (Ton chemin : les plus récentes ; séance commune : du jour). */
  answersOf: (userIds: readonly string[], questionIds: readonly string[]) => Promise<readonly TheirAnswer[]>;
  /**
   * Choix déjà figé pour la journée (D11) : ces personnes, dans cet ordre, sans en choisir d'autres ; une personne qui
   * n'est plus présentable (bloquée, suspendue, lien noué entre-temps) sort de la liste. `[]` : personne, la raison redite.
   */
  only?: readonly string[];
}

@Injectable()
export class PersonOfDayService {
  constructor(
    @Inject(ListEncounters) private readonly listEncounters: ListEncounters,
    @Inject(AvatarBlurs) private readonly blurs: AvatarBlurs,
    @Inject(PLACES) private readonly places: PlacesRepository,
  ) {}

  async pick(i: PersonOfDayInput): Promise<{ people: CheminPerson[]; empty: CheminResult['empty'] }> {
    const t = cheminText.in(i.locale);
    const r = await this.listEncounters.execute(i.userId, { record: false });
    const fresh = r.suggestions.filter((s) => !s.waved);
    const pool = i.only
      ? i.only.flatMap((id) => r.suggestions.filter((s) => s.profile.id === id))
      : (fresh.length > 0 ? fresh : r.suggestions).slice(0, 20);
    if (pool.length === 0) {
      const reason = !isMatchable(i.vision) ? 'not_ready' : (await this.places.find(i.userId)) ? 'first_here' : 'no_location';
      return { people: [], empty: { reason, title: t.empty[reason].title, text: t.empty[reason].text(i.minimoa) } };
    }
    const theirs = await i.answersOf(
      pool.map((s) => s.profile.id),
      i.session.map((s) => s.question.id),
    );
    const byUser = new Map<string, Map<string, Pick<CheminAnswerInput, 'optionId' | 'value'>>>();
    for (const a of theirs) byUser.set(a.userId, (byUser.get(a.userId) ?? new Map()).set(a.questionId, { optionId: a.optionId, value: a.value }));
    const candidates = pool.map((s) => ({ id: s.profile.id, compatibility: s.compatibility, answers: byUser.get(s.profile.id) ?? new Map() }));
    const picks: { id: string; tags: string[]; openerQuestionId: string | null }[] = [];
    // Figé : chaque personne gardée, dans l'ordre ; ses traits partagés recalculés (mêmes réponses du jour).
    if (i.only) for (const c of candidates) picks.push(pickPersonOfDay(i.session, [c]) ?? { id: c.id, tags: [], openerQuestionId: null });
    for (let n = 0; !i.only && n < Math.max(1, i.count); n++) {
      const rest = candidates.filter((c) => !picks.some((p) => p.id === c.id));
      if (rest.length === 0) break;
      const pick = pickPersonOfDay(i.session, rest);
      picks.push(pick ?? { id: rest[0]!.id, tags: [], openerQuestionId: null });
    }
    const chosen = picks.flatMap((p) => {
      const s = pool.find((x) => x.profile.id === p.id);
      return s ? [{ pick: p, s }] : [];
    });
    // Sa vignette très floue (jamais la photo d'origine avant le lien), ou son minimoa.
    const faces = await this.blurs.urls(chosen.map((c) => c.s.profile));
    const dtos = toEncountersDto({ ...r, incoming: [], suggestions: chosen.map((c) => c.s) }, i.locale, faces).suggestions;
    const people = chosen.map(({ pick, s }, k): CheminPerson => {
      const suggestion = dtos[k]!;
      // « Vous deux : » d'abord les traits partagés de la séance, complétés par les points communs de la vision.
      const points = pick.tags.flatMap((tag) => (t.tags[tag] ? [t.tags[tag]!] : []));
      for (const c of suggestion.explanation.common) if (points.length < 2) points.push(c.text);
      const openerQ = pick.openerQuestionId ? i.live.questions.get(pick.openerQuestionId) : undefined;
      const opener = openerQ ? inLocale(openerQ.texts, i.locale).opener : '';
      const line = t.person.line[seedOf('chemin-person', i.userId, s.profile.id) % t.person.line.length] ?? t.person.line[0]!;
      return {
        suggestion,
        title: t.person.title,
        line: line(i.minimoa, s.profile.displayName),
        together: { title: t.person.together, points: points.slice(0, 3) },
        opener: opener ? { text: opener, questionId: openerQ?.id ?? null } : { text: t.person.openerFallback, questionId: null },
      };
    });
    return { people, empty: null };
  }
}
