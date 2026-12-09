import { Inject, Injectable } from '@nestjs/common';
import type { Clock } from '../../../shared/clock';
import { BLOCKS, CLOCK, PROFILES } from '../../../shared/tokens';
import { AccountGate } from '../../admin/application/account-gate';
import type { SuspensionsRepository } from '../../admin/ports';
import { SUSPENSIONS } from '../../admin/tokens';
import type { Profile, ProfilesRepository } from '../../me/ports';
import type { BlocksRepository } from '../ports';

/**
 * Pour quoi une personne est montrée :
 * - `suggest` : proposée en rencontre, coucou reçu, page d'invitation ou « 3 mots », compteur du paywall ;
 * - `map` : épingle sur la carte (en plus : pas en mode discret, position consentie).
 */
export type AudiencePurpose = 'suggest' | 'map' | 'group' | 'habits' | 'together' | 'table';
// - `group` : membre d'un groupe vu par un autre membre, invitation à un groupe (mêmes règles que `suggest`) ;
// - `habits` : ses habitudes, leur série et sa rigueur (en plus : réglage « Montrer mes habitudes » activé, spéc §25) ;
// - `together` : compté dans une suggestion « la tenir ensemble » (en plus : habitudes montrées, pas en mode discret,
//   position consentie, spéc §26) ;
// - `table` : place à la tablée d'un plan, vue par une autre place (mêmes règles que `suggest`, ADR 0001 §6).

/**
 * Seul endroit qui décide si une personne est « utilisable » pour une autre (docs/ARCHITECTURE.md) :
 * - supprimée : son profil n'existe plus ;
 * - suspendue par la modération : jamais proposée, jamais sur la carte, ne reçoit aucun push ;
 * - bloquée dans un sens ou dans l'autre : invisible pour l'autre ;
 * - mode discret : absente de la carte seulement (elle reste proposée en rencontre) ;
 * - monde d'exemple du compte de revue d'Apple (`profiles.review_world`) : une personne n'est montrée qu'à quelqu'un du
 *   même monde. Les personnes fictives et le compte de revue ne croisent donc jamais un vrai compte (rencontres, carte,
 *   coucous, invitations, « 3 mots », compteur du paywall), et les vrais comptes n'entrent jamais dans ce monde.
 * Relu à chaque requête (les caches des suggestions et de la carte ne gardent que la compatibilité).
 */
@Injectable()
export class Audience {
  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(BLOCKS) private readonly blocks: BlocksRepository,
    @Inject(SUSPENSIONS) private readonly suspensions: SuspensionsRepository,
    @Inject(AccountGate) private readonly gate: AccountGate,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Profils de `ids` que `viewerId` peut voir pour cet usage (l'ordre de `ids` est gardé). */
  async visible(viewerId: string, ids: readonly string[], purpose: AudiencePurpose): Promise<Profile[]> {
    const wanted = [...new Set(ids.filter((id) => id !== viewerId))];
    if (wanted.length === 0) return [];
    const [profiles, blocked, suspended] = await Promise.all([
      this.profiles.findByIds([...wanted, viewerId]),
      this.blocks.blockedEitherWay(viewerId),
      this.suspensions.activeAmong(wanted, this.clock.now().toISOString()),
    ]);
    const byId = new Map(profiles.map((p) => [p.id, p]));
    const world = sameWorld(byId.get(viewerId)?.reviewWorld);
    return wanted.flatMap((id) => {
      const p = byId.get(id);
      if (!p || blocked.has(id) || suspended.has(id) || !world(p.reviewWorld)) return [];
      if ((purpose === 'map' || purpose === 'together') && (p.discreet || !p.locationConsentAt)) return [];
      if ((purpose === 'habits' || purpose === 'together') && p.showHabits === false) return [];
      return [p];
    });
  }

  /** Identifiants seulement (même règle que `visible`). */
  async visibleIds(viewerId: string, ids: readonly string[], purpose: AudiencePurpose): Promise<Set<string>> {
    return new Set((await this.visible(viewerId, ids, purpose)).map((p) => p.id));
  }

  /** `targetId` peut-il être joint par `viewerId` (coucou, invitation) ? */
  async reachable(viewerId: string, targetId: string): Promise<Profile | null> {
    return (await this.visible(viewerId, [targetId], 'suggest'))[0] ?? null;
  }

  /**
   * Personne joignable par une page publique (invitation, « 3 mots ») : existe, n'est pas suspendue, et n'appartient
   * pas au monde d'exemple du compte de revue.
   */
  async publiclyVisible(profile: Profile | null): Promise<Profile | null> {
    if (!profile || profile.reviewWorld) return null;
    return (await this.gate.isSuspended(profile.id)) ? null : profile;
  }

  /**
   * Personnes avec qui `viewerId` a un blocage, dans un sens ou dans l'autre. Un lien avec elles n'existe plus pour lui :
   * absent de la liste des chats, et sa fiche, ses messages et ses souvenirs répondent « introuvable » (`LinkSession`) ;
   * jamais de photo de l'autre (`LinkPresenter`).
   */
  async blockedPartners(viewerId: string): Promise<Set<string>> {
    return this.blocks.blockedEitherWay(viewerId);
  }

  /** Le lien entre `viewerId` et `otherId` peut-il lui être montré (pas de blocage entre eux) ? */
  async linkVisible(viewerId: string, otherId: string): Promise<boolean> {
    return !(await this.blocks.blockedEitherWay(viewerId)).has(otherId);
  }

  /**
   * Plans (docs/adr/0001-plans.md §6) : les plans que `viewer` peut voir, parmi `plans` (identifiants rendus). Un plan
   * n'existe pas pour lui quand qui pose a disparu, est suspendu, bloqué (dans un sens ou l'autre) ou d'un autre monde
   * de revue ; quand il a un blocage avec une personne assise (« plus jamais à la même table ») ; et « Entre filles »
   * n'existe que pour les femmes et les personnes non binaires. Ses propres plans restent visibles pour qui pose.
   */
  async plansVisible(
    viewer: Pick<Profile, 'id' | 'gender' | 'reviewWorld'>,
    plans: readonly { id: string; hostId: string | null; womenOnly: boolean; reviewWorld: string | null; seatedIds: readonly string[] }[],
  ): Promise<Set<string>> {
    if (plans.length === 0) return new Set();
    const hosts = [...new Set(plans.flatMap((p) => (p.hostId && p.hostId !== viewer.id ? [p.hostId] : [])))];
    const [profiles, blocked, suspended] = await Promise.all([
      this.profiles.findByIds(hosts),
      this.blocks.blockedEitherWay(viewer.id),
      this.suspensions.activeAmong(hosts, this.clock.now().toISOString()),
    ]);
    const byId = new Map(profiles.map((p) => [p.id, p]));
    const protectedViewer = viewer.gender === 'femme' || viewer.gender === 'non_binaire';
    const out = new Set<string>();
    for (const p of plans) {
      if (!p.hostId) continue;
      if ((p.reviewWorld ?? null) !== (viewer.reviewWorld ?? null)) continue;
      // Qui pose voit toujours son plan (sinon un invité qui le bloque enfermerait toute la tablée) ; le blocage fait
      // partir l'un des deux (`PlanExits.onBlock`).
      if (p.hostId === viewer.id) {
        out.add(p.id);
        continue;
      }
      if (p.seatedIds.some((id) => blocked.has(id))) continue;
      const host = byId.get(p.hostId);
      if (!host || blocked.has(p.hostId) || suspended.has(p.hostId) || (host.reviewWorld ?? null) !== (viewer.reviewWorld ?? null)) continue;
      if (p.womenOnly && !protectedViewer) continue;
      out.add(p.id);
    }
    return out;
  }

  /**
   * Visage d'une place vue par une autre (ADR §6 et C10, `tableFace`) : net entre deux places confirmées du même plan,
   * jusqu'à l'effacement du chat. Minimoa+ (`viewerPlus` : `entitlements(plus).planFaces`, revue globale I3, décision du
   * fondateur) : net aussi avant sa propre confirmation, **seulement pour une place déjà confirmée** (une place en attente
   * reste floue pour tout le monde) et **jamais pour la place de qui pose** (`seatIsHost`, revue globale C1) : son prénom
   * est public sur le plan, un visage net s'y ajouterait ; elle n'est nette qu'entre places confirmées. Sinon vignette
   * floue (ou le minimoa). Sa propre place : nette. Le prénom ne suit pas le visage : il reste réservé aux places
   * confirmées (et à qui pose).
   */
  tableFace(i: { self: boolean; viewerConfirmed: boolean; seatConfirmed: boolean; chatOpen: boolean; viewerPlus: boolean; seatIsHost: boolean }): 'clear' | 'blurred' {
    if (i.self) return 'clear';
    // Jamais prénom et visage net ensemble avant confirmation (qui pose), jamais une place en attente.
    if (i.viewerPlus && i.seatConfirmed && !i.seatIsHost) return 'clear';
    return i.viewerConfirmed && i.seatConfirmed && i.chatOpen ? 'clear' : 'blurred';
  }

  /** Personnes suspendues en ce moment parmi `ids`, lues sans cache (minuteurs : places à retirer). */
  async suspendedAmong(ids: readonly string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    return new Set(await this.suspensions.activeAmong([...new Set(ids)], this.clock.now().toISOString()));
  }

  /** Compte suspendu en ce moment (cache de 30 s de la garde de compte). */
  async isSuspended(userId: string): Promise<boolean> {
    return this.gate.isSuspended(userId);
  }

  /** Peut-on lui envoyer un push ? (non : compte suspendu). */
  async canNotify(userId: string): Promise<boolean> {
    return !(await this.gate.isSuspended(userId));
  }
}

/** Même monde : tous deux hors de tout monde d'exemple, ou dans le même. */
const sameWorld =
  (viewer: string | null | undefined) =>
  (other: string | null | undefined): boolean =>
    (viewer ?? null) === (other ?? null);
