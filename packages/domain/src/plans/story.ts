/**
 * L'histoire de la tablée (docs/adr/0001-plans.md, C4), pure : trois faits au plus, un par famille, dans cet ordre :
 * complément (goûts), réponse commune (trait d'une option choisie par deux personnes au moins, la séance du jour
 * d'abord), soin commun. Tablée confirmée seulement ; les phrases sont écrites dans `packages/content`.
 *
 * Vie privée : un fait n'existe que s'il est partagé par deux personnes au moins de la tablée ; jamais la réponse d'une
 * personne seule, jamais une question passée ; seuls les traits de `SPOKEN_CARE` sont dits.
 */
import type { Day } from '../days';
import { type CareStyle, isSpokenCare } from './care-style';

export interface StoryMember {
  userId: string;
  tastes: Readonly<Record<string, string>>;
  /** Traits des réponses aux séances (hors « je passe »), avec leur jour. */
  tags: readonly { day: Day; tag: string }[];
  care: CareStyle;
}

export type StoryFact =
  /** « Camille connaît toutes les adresses. Toi, tu viens d’arriver. » (`trait` : ce qu'est l'autre). */
  | { kind: 'complement'; others: string[]; trait: 'par_coeur' | 'arrive' }
  /** « Sasha et toi, ce matin : <trait>. » */
  | { kind: 'answer'; others: string[]; tag: string; today: boolean; total: number }
  /** « Léa et Tom nourrissent leur minimoa avant qu’il ait faim. » (`withViewer` : « … et toi »). */
  | { kind: 'care'; others: string[]; withViewer: boolean; trait: keyof CareStyle; value: string; total: number };

export const STORY_MAX = 3;

/** Ordre des traits de soin dits dans l'histoire. */
const CARE_ORDER: readonly (keyof CareStyle)[] = ['attention', 'rythme', 'moment', 'geste'];

export function tableStoryFacts(viewerId: string, members: readonly StoryMember[], today: Day): StoryFact[] {
  const me = members.find((m) => m.userId === viewerId);
  if (!me) return [];
  const others = members.filter((m) => m.userId !== viewerId);
  const facts: StoryFact[] = [];

  // 1. Complément : « par cœur » ↔ « je viens d’arriver ».
  const want = me.tastes.quartier === 'arrive' ? 'par_coeur' : me.tastes.quartier === 'par_coeur' ? 'arrive' : null;
  const complements = want ? others.filter((o) => o.tastes.quartier === want).map((o) => o.userId) : [];
  if (want && complements.length > 0) facts.push({ kind: 'complement', others: complements.slice(0, 1), trait: want });

  // 2. Réponse commune avec moi : le jour même d'abord, puis la plus partagée.
  const myTags = new Map<string, boolean>();
  for (const t of me.tags) myTags.set(t.tag, (myTags.get(t.tag) ?? false) || t.day === today);
  let best: { tag: string; today: boolean; others: string[] } | null = null;
  for (const [tag, mineToday] of myTags) {
    const withMe = others.filter((o) => o.tags.some((t) => t.tag === tag));
    if (withMe.length === 0) continue;
    const sameDay = mineToday && withMe.some((o) => o.tags.some((t) => t.tag === tag && t.day === today));
    const cand = { tag, today: sameDay, others: withMe.map((o) => o.userId) };
    if (!best || (cand.today && !best.today) || (cand.today === best.today && (cand.others.length > best.others.length || (cand.others.length === best.others.length && cand.tag < best.tag)))) best = cand;
  }
  // `total` : toutes les personnes qui partagent le fait, moi compris (les prénoms, eux, sont limités à deux).
  if (best) facts.push({ kind: 'answer', others: best.others.slice(0, 2), tag: best.tag, today: best.today, total: best.others.length + 1 });

  // 3. Soin commun : un trait dicible partagé par deux personnes au moins (moi compris ou non).
  for (const trait of CARE_ORDER) {
    const values = new Map<string, string[]>();
    for (const m of members) {
      const v = m.care[trait];
      if (isSpokenCare(v)) values.set(v, [...(values.get(v) ?? []), m.userId]);
    }
    const shared = [...values.entries()].filter(([, ids]) => ids.length >= 2).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))[0];
    if (!shared) continue;
    const [value, ids] = shared;
    facts.push({ kind: 'care', others: ids.filter((id) => id !== viewerId).slice(0, 3), withViewer: ids.includes(viewerId), trait, value, total: ids.length });
    break;
  }
  return facts.slice(0, STORY_MAX);
}
