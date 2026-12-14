import { Inject, Injectable } from '@nestjs/common';
import { type VisionVia, visionIntroLine, wavedAtYouLine } from '@blowy/content';
import { type FarSummary, type Shape, type WaveAllowance, ZONE_RADIUS_KM, entitlements, farSummary, shapeOf } from '@blowy/domain';
import { type Clock, todayOf } from '../../../shared/clock';
import { DomainError } from '../../../shared/errors';
import { seedOf } from '../../../shared/seed';
import { BLOCKS, CLOCK, ENCOUNTERS, LINKS, PETS, PROFILES } from '../../../shared/tokens';
import type { LinksRepository } from '../../links/ports';
import type { Profile, ProfilesRepository } from '../../me/ports';
import { livePet } from '../../pets/application/pet-catch-up';
import { PetCharacter } from '../../pets/application/pet-character';
import type { PetRecord, PetsRepository } from '../../pets/ports';
import { Audience } from '../../safety/application/audience';
import type { BlocksRepository } from '../../safety/ports';
import { Matchmaker } from '../../vision/application/matchmaker';
import { type ExplanationInput, firstCommonLine } from '../../vision/interface/vision.presenter';
import { ENCOUNTER_PROPOSALS, ENCOUNTER_SKIPS, type EncounterRecord, type EncounterSkipsRepository, type EncountersRepository, type ProposalsRepository } from '../ports';
import { WaveGuard } from './wave-guard';

export interface Candidate {
  profile: Profile;
  pet: PetRecord;
  /** Compatibilité de vision (0 si elle ne peut pas être expliquée : `explanation` est alors null). */
  compatibility: number;
  explanation: ExplanationInput | null;
  intro: string;
}

export interface IncomingResult extends Candidate {
  encounter: EncounterRecord;
}

export interface SuggestionResult extends Candidate {
  via: VisionVia;
  mutualName: string | null;
  waved: boolean;
  explanation: ExplanationInput;
}

export interface EncountersResult {
  incoming: IncomingResult[];
  suggestions: SuggestionResult[];
  petShape: Shape;
  /** Où en sont tes coucous (plafond du jour, attente) : l'app désactive « Faire signe » quand c'est bloqué. */
  waves: WaveAllowance;
  /** « Vu de loin » (sans Minimoa+) : vraies personnes compatibles au-delà de la zone, pas encore présentées ; null sinon. */
  far: FarSummary | null;
  /** W-A7p : personnes compatibles présentables dans le rayon (après `Audience`), et l'espèce de leur minimoa. */
  around?: { count: number; species: import('@blowy/domain').Species[] };
}

/** Amis d'amis examinés au plus (ils échappent au filtre de zone, pas aux autres). */
const FRIEND_OF_FRIEND_CAP = 100;

/**
 * Rencontres : les coucous reçus, puis les personnes que le minimoa présente. Seules passent les personnes
 * compatibles (filtres durs de la vision et seuil de 70) : amis d'amis d'abord (où qu'ils soient), puis
 * celles de la zone de recherche (10 km sans Minimoa+, 20 km avec : `entitlements().matchRadiusKm`), les plus
 * compatibles d'abord. Sans position : seulement les amis d'amis.
 * Le plafond du jour est fixe (`entitlements().presentationsPerDay` : 3, ou 10 avec Minimoa+), quelle que soit la forme
 * du minimoa (les soins ne bloquent pas les gens). Le
 * nombre réel dépend des personnes compatibles autour (et des amis d'amis). Les coucous reçus restent toujours visibles.
 */
@Injectable()
export class ListEncounters {
  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(PETS) private readonly pets: PetsRepository,
    @Inject(LINKS) private readonly links: LinksRepository,
    @Inject(ENCOUNTERS) private readonly encounters: EncountersRepository,
    @Inject(BLOCKS) private readonly blocks: BlocksRepository,
    @Inject(PetCharacter) private readonly character: PetCharacter,
    @Inject(Matchmaker) private readonly matchmaker: Matchmaker,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(Audience) private readonly audience: Audience,
    @Inject(ENCOUNTER_PROPOSALS) private readonly proposals: ProposalsRepository,
    @Inject(WaveGuard) private readonly guard: WaveGuard,
    @Inject(ENCOUNTER_SKIPS) private readonly skips: EncounterSkipsRepository,
  ) {}

  /** Plus grand nombre de suggestions déjà noté par personne et par jour (dans cette instance) : une écriture quand il augmente. */
  private readonly recorded = new Map<string, number>();

  private async recordProposals(userId: string, day: string, shown: readonly SuggestionResult[], review = false): Promise<void> {
    // Monde d'exemple du compte de revue : hors statistiques.
    if (review) return;
    const key = `${day}:${userId}`;
    if (shown.length === 0 || (this.recorded.get(key) ?? 0) >= shown.length) return;
    if (this.recorded.size > 50_000) this.recorded.clear();
    this.recorded.set(key, shown.length);
    try {
      await this.proposals.record(day, userId, shown.length, shown.reduce((sum, s) => sum + s.compatibility, 0));
    } catch {
      this.recorded.delete(key); // statistique seulement : jamais d'erreur pour la personne
    }
  }

  /**
   * Personnes qui attendent la personne aujourd'hui (signes reçus et présentations du jour), sans rien noter dans les
   * statistiques : pour le premier pas « les gens » (fidélisation), qui dit honnêtement s'il y a quelqu'un ou non.
   */
  async waiting(userId: string): Promise<number> {
    const r = await this.execute(userId, { record: false });
    return r.incoming.length + r.suggestions.length;
  }

  async execute(userId: string, opts: { record?: boolean } = {}): Promise<EncountersResult> {
    const me = await this.profiles.findById(userId);
    if (!me) throw new DomainError('not_onboarded');
    const now = this.clock.now();
    const today = todayOf(this.clock);
    const [myPet, blocked, involved, myLinks, seeker, skipped] = await Promise.all([
      this.character.load(userId),
      this.blocks.blockedEitherWay(userId),
      this.encounters.listInvolving(userId),
      this.links.listForUsers([userId]),
      this.matchmaker.seeker(me),
      this.skips.listForDay(userId, today),
    ]);
    const otherOf = (a: string, b: string): string => (a === userId ? b : a);
    const petShape = shapeOf(myPet.needs);
    // Le minimoa présente un nombre fixe de personnes par jour (3, ou 10 avec Minimoa+) : plus de quota lié à sa forme.
    const quota = entitlements(seeker.plus).presentationsPerDay;

    const linked = new Set(myLinks.map((l) => otherOf(l.userA, l.userB)));
    const declined = new Set(involved.filter((e) => e.status === 'declined').map((e) => otherOf(e.fromUser, e.toUser)));
    const incoming = involved.filter((e) => e.toUser === userId && e.status === 'waved' && !blocked.has(e.fromUser) && !linked.has(e.fromUser));
    const pendingFrom = new Set(incoming.map((e) => e.fromUser));
    const myWaves = new Set(involved.filter((e) => e.fromUser === userId && e.status === 'waved').map((e) => e.toUser));
    // « Pas cette fois » : écartée des présentations du jour seulement (ses coucous reçus restent visibles).
    const excluded = (id: string): boolean => id === userId || blocked.has(id) || linked.has(id) || declined.has(id) || pendingFrom.has(id) || skipped.has(id);

    // Amis d'amis : les personnes liées à mes liens (hors archivés).
    const friends = myLinks.filter((l) => l.status !== 'archived').map((l) => otherOf(l.userA, l.userB));
    const mutualOf = new Map<string, string>();
    if (quota > 0) {
      for (const l of await this.links.listForUsers(friends)) {
        if (l.status === 'archived') continue;
        for (const [friend, candidate] of [[l.userA, l.userB], [l.userB, l.userA]] as const) {
          if (friends.includes(friend) && !excluded(candidate) && !mutualOf.has(candidate) && mutualOf.size < FRIEND_OF_FRIEND_CAP) mutualOf.set(candidate, friend);
        }
      }
    }

    const around = quota > 0 ? (await this.matchmaker.nearby(seeker)).filter((m) => !excluded(m.userId) && !mutualOf.has(m.userId)) : [];
    // Rayon des présentations (décision du 13 déc. 2026) : 10 km sans Minimoa+, 20 km avec. Au-delà, « vu de loin ».
    const radiusKm = entitlements(seeker.plus).matchRadiusKm;
    const nearby = around.filter((m) => m.distanceKm <= radiusKm);
    const wanted = [...new Set([...mutualOf.keys(), ...mutualOf.values(), ...nearby.map((m) => m.userId), ...pendingFrom])];
    // Supprimés, suspendus et bloqués disparaissent ici (Audience) : ni suggestion, ni coucou reçu, ni ami commun.
    const [profiles, pets] = await Promise.all([this.audience.visible(userId, wanted, 'suggest'), this.pets.findByOwners(wanted)]);
    const profileById = new Map(profiles.map((p) => [p.id, p]));
    const petByOwner = new Map(pets.map((p) => [p.ownerId, livePet(p, now)]));

    const fofProfiles = [...mutualOf.keys()].flatMap((id) => profileById.get(id) ?? []);
    const incomingProfiles = [...pendingFrom].flatMap((id) => profileById.get(id) ?? []);
    const [fofMatches, incomingExplained] = await Promise.all([this.matchmaker.matchAmong(seeker, fofProfiles), this.matchmaker.explainFor(seeker, incomingProfiles)]);

    const incomingOut = incoming.flatMap((encounter): IncomingResult[] => {
      const profile = profileById.get(encounter.fromUser);
      const pet = petByOwner.get(encounter.fromUser);
      if (!profile || !pet) return [];
      const c = incomingExplained.get(encounter.fromUser) ?? null;
      return [
        {
          profile,
          pet,
          encounter,
          compatibility: c?.score ?? 0,
          explanation: c,
          intro: wavedAtYouLine(me.locale, pet.name, seedOf('incoming', encounter.id)),
        },
      ];
    });

    const suggestion = (id: string, via: VisionVia, score: number, explanation: ExplanationInput): SuggestionResult[] => {
      const profile = profileById.get(id);
      const pet = petByOwner.get(id);
      if (!profile || !pet) return [];
      const mutualId = mutualOf.get(id);
      const mutualName = mutualId ? (profileById.get(mutualId)?.displayName ?? null) : null;
      const intro = visionIntroLine(me.locale, { other: pet.name, via, mutualName, firstCommon: firstCommonLine(explanation, me.locale) }, seedOf('intro', userId, id, today));
      return [{ profile, pet, compatibility: score, explanation, via, mutualName, intro, waved: myWaves.has(id) }];
    };

    const fofOut = [...fofMatches.entries()]
      .flatMap(([id, c]) => suggestion(id, 'friend_of_friend', c.score, c))
      .sort((a, b) => b.compatibility - a.compatibility || a.profile.id.localeCompare(b.profile.id));
    const nearbyOut = nearby.flatMap((m) => suggestion(m.userId, 'nearby', m.score, m));

    const suggestions = [...fofOut, ...nearbyOut].slice(0, quota);
    if (opts.record !== false) await this.recordProposals(userId, today, suggestions, !!me.reviewWorld);
    const far = seeker.plus ? null : await this.farAway(userId, around, new Set([...suggestions.map((s) => s.profile.id), ...myWaves]));
    const waves = await this.guard.allowance(me);
    // W-A7p : toutes les personnes compatibles présentables dans le rayon (pas seulement celles du jour).
    const aroundIds = nearby.map((m) => m.userId).filter((id) => profileById.has(id) && petByOwner.has(id));
    const compatibleAround = { count: aroundIds.length, species: aroundIds.slice(0, 8).map((id) => petByOwner.get(id)!.species) };
    return { incoming: incomingOut, suggestions, petShape, waves, far, around: compatibleAround };
  }

  /**
   * « Vu de loin » (docs/DESIR.md) : les personnes compatibles au-delà de la zone (la carte gratuite ne les montre
   * pas), ni présentées aujourd'hui ni déjà saluées, et montrables sur la carte (Audience `map` : ni discrètes, ni
   * bloquées, ni suspendues). Un nombre seulement ; null s'il n'y a personne.
   */
  private async farAway(userId: string, nearby: readonly { userId: string; distanceKm: number; score: number }[], shown: ReadonlySet<string>): Promise<FarSummary | null> {
    const beyond = nearby.filter((m) => m.distanceKm > ZONE_RADIUS_KM && !shown.has(m.userId));
    if (beyond.length === 0) return null;
    const visible = new Set((await this.audience.visible(userId, beyond.map((m) => m.userId), 'map')).map((p) => p.id));
    const summary = farSummary(beyond.filter((m) => visible.has(m.userId)).map((m) => m.score));
    return summary.count > 0 ? summary : null;
  }
}
