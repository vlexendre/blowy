import { Inject, Injectable, Logger } from '@nestjs/common';
import type { OnboardBody } from '@blowy/contract';
import { facturationText, habitById, rituelsText, textOf, visionText, welcomeEmail } from '@blowy/content';
import { GAUGE_KEYS, type Gauges, MIN_AGE, START_NEEDS, ZERO_GAUGES, ageOn, clampGauge, cleanPetName } from '@blowy/domain';
import type { Env } from '../../../config/env';
import { Notifier } from '../../../integrations/mailer/notifier';
import { type Clock, todayOf } from '../../../shared/clock';
import { DomainError, errorText } from '../../../shared/errors';
import type { Ids } from '../../../shared/ids';
import { CLOCK, ENV, IDS, ONBOARDED_HOOK, PETS, PROFILES } from '../../../shared/tokens';
import { CreateLink } from '../../links/application/create-link.usecase';
import { Bans } from '../../retention/application/bans';
import { PetCharacter } from '../../pets/application/pet-character';
import { Wardrobe } from '../../pets/application/wardrobe';
import type { PetsRepository } from '../../pets/ports';
import { Locations } from '../../vision/application/locations';
import { VisionRecorder } from '../../vision/application/vision-recorder';
import { checkAnswers } from '../../vision/application/vision.usecases';
import { ContentFilter } from '../../moderation/content-filter';
import { HabitsService } from '../../rituels/application/habits.service';
import type { OnboardedHook, Profile, ProfilesRepository } from '../ports';
import { Growth } from '../../growth/application/growth';
import { Codes } from '../../growth/application/codes';
import { hasPlans } from '../../../shared/plans-build';
import type { TasteAnswersRepository } from '../../plans/ports';
import { TASTE_ANSWERS } from '../../plans/tokens';

export interface OnboardInput {
  userId: string;
  email: string | null;
  body: OnboardBody;
  /** « Tu es » vraiment envoyé par l'app (le contrat le met à `non_dit` par défaut) : seul lui pose `genderSetAt`. */
  genderSent?: boolean;
}

const CODE_ATTEMPTS = 8;

/**
 * Création du profil et du pet. Ordre choisi pour rester cohérent sans transaction :
 * profil, puis pet (un profil sans pet est repris au prochain essai), puis le reste (best effort).
 */
@Injectable()
export class Onboard {
  private readonly logger = new Logger('Onboard');

  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(PETS) private readonly pets: PetsRepository,
    @Inject(PetCharacter) private readonly character: PetCharacter,
    @Inject(Wardrobe) private readonly wardrobe: Wardrobe,
    @Inject(CreateLink) private readonly createLink: CreateLink,
    @Inject(Notifier) private readonly notifier: Notifier,
    @Inject(ONBOARDED_HOOK) private readonly hook: OnboardedHook,
    @Inject(Locations) private readonly locations: Locations,
    @Inject(VisionRecorder) private readonly vision: VisionRecorder,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IDS) private readonly ids: Ids,
    @Inject(ENV) private readonly env: Env,
    @Inject(Bans) private readonly bans: Bans,
    @Inject(ContentFilter) private readonly filter: ContentFilter,
    @Inject(HabitsService) private readonly habits: HabitsService,
    @Inject(Growth) private readonly growth: Growth,
    @Inject(Codes) private readonly codes: Codes,
    @Inject(TASTE_ANSWERS) private readonly tastes: TasteAnswersRepository,
  ) {}

  async execute({ userId, email, body, genderSent = false }: OnboardInput): Promise<void> {
    const today = todayOf(this.clock);
    if (ageOn(body.birthdate, today) < MIN_AGE) throw new DomainError('too_young');
    const existing = await this.profiles.findById(userId);
    if (existing && (await this.pets.findByOwner(userId))) throw new DomainError('already_onboarded');
    // Exclusion définitive : même identifiant Apple ou Google qu'un compte exclu il y a moins de 3 ans.
    if (await this.bans.isBanned(userId)) throw new DomainError('forbidden', textOf(facturationText, (t) => t.moderation.banned));
    // Tout est vérifié avant d'écrire quoi que ce soit.
    // Le test se passe avant le compte ; sans réponses, l'inscription passe et `Me.visionTestDone` vaut faux.
    checkAnswers(body.visionAnswers, true);
    // Prénom et nom du minimoa : vus par des inconnus, passés au filtre des contenus (refus clair, rien n'est écrit).
    this.filter.checkName('display_name', body.displayName, body.locale);
    this.filter.checkName('pet_name', body.pet.name, body.locale);
    const nowIso = this.clock.now().toISOString();
    // On ne demande plus ce que les gens cherchent (spéc. §27) : `seeking`, `whom`, `consents.sensitive` d'une ancienne app sont ignorés.
    // « Tu es » répondu (plans : ni poser ni s'asseoir sans lui, ADR 0001 §6).
    // Seule une build « Plans » pose la question « Tu es » ; l'ancienne app envoie toujours un genre (`non_dit` par défaut).
    const identity = { gender: body.gender, ...(genderSent && hasPlans(this.env.appVersions) ? { genderSetAt: nowIso } : {}) };
    if (body.location && !body.consents.location) throw new DomainError('invalid', textOf(visionText, (t) => t.errors.locationConsent));
    // Étape « Tes habitudes » (spéc §25) : habitudes du catalogue, 2 au plus, sans doublon.
    if (body.habits.some((h) => !habitById(h.habitId)) || new Set(body.habits.map((h) => h.habitId)).size !== body.habits.length) {
      throw new DomainError('invalid', textOf(rituelsText, (t) => t.errors.habitUnknown));
    }

    const profile = existing
      ? await this.profiles.update(userId, { ...identity, locale: body.locale, ...(body.consents.location && !existing.locationConsentAt ? { locationConsentAt: nowIso } : {}) })
      : await this.createProfile(userId, body, identity);
    // Vision et position avant le pet : refaits à l'identique si l'inscription est reprise.
    if (body.visionAnswers.length > 0) await this.vision.answerTest(userId, body.visionAnswers);
    if (body.location) await this.locations.record(userId, { lat: body.location.latitude, lng: body.location.longitude }, true);
    // Les 5 questions de l'inscription (builds « Plans ») : « ta première séance », une ligne par question.
    if (body.tastes) {
      await this.tastes.put(
        Object.entries(body.tastes).map(([questionId, choice]) => ({ userId, questionId, choice, source: 'onboarding' as const, answeredOn: today })),
      );
    }
    const petName = cleanPetName(body.pet.name);
    if (!petName) throw new DomainError('invalid', errorText('petNameEmpty'));
    const gauges = startingGauges(body.quiz);
    const now = this.clock.now().toISOString();
    await this.pets.create({
      id: this.ids.uuid(),
      ownerId: userId,
      name: petName,
      species: body.pet.species,
      gauges: ZERO_GAUGES,
      decayedOn: today,
      needs: START_NEEDS,
      needsAt: now,
      careDays: 0,
      lastCareOn: null,
      bestStreak: 0,
      outfit: {},
      renamedAt: null,
      createdAt: now,
    });
    await this.character.apply(userId, 'quiz', { extra: gauges });
    // Objets de départ, avant tout lien : ils ne sont pas « nouveaux » à la première vue du pet.
    await this.wardrobe.sync(userId);
    // Habitudes choisies à l'inscription (« tous les jours » par défaut) ; une inscription reprise ne les double pas.
    for (const h of body.habits) {
      try {
        await this.habits.add(userId, h.habitId, h.rhythm ?? 'daily');
      } catch (err) {
        if (!(err instanceof DomainError && err.code === 'conflict')) throw err;
      }
    }

    if (body.inviteCode) await this.joinInviter(userId, body.inviteCode.trim().toUpperCase());
    // D'où vient la personne (lien ouvert ou code tapé) et l'étape « inscrit » : jamais bloquant (docs/VIRALITE.md).
    try {
      if (!profile.reviewWorld) await this.growth.onboarded(userId, await this.codes.attribution(userId, { inviteCode: body.inviteCode, attribution: body.attribution }));
    } catch (err) {
      this.logger.warn(`source du compte non notée : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
    }
    if (!profile.welcomeSentAt) {
      const sent = await this.notifier.notify(userId, welcomeEmail(profile.locale, { displayName: profile.displayName, petName, appUrl: this.env.webUrl }), email);
      if (sent) await this.profiles.update(userId, { welcomeSentAt: this.clock.now().toISOString() });
    }
    try {
      await this.hook.onOnboarded(userId);
    } catch (err) {
      this.logger.warn(`suite de l'inscription non faite : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
    }
  }

  private async createProfile(userId: string, body: OnboardBody, identity: Pick<Profile, 'gender'> & Partial<Pick<Profile, 'genderSetAt'>>): Promise<Profile> {
    const now = this.clock.now().toISOString();
    const profile: Profile = {
      id: userId,
      displayName: body.displayName,
      birthdate: body.birthdate,
      ...identity,
      locale: body.locale,
      discreet: false,
      // Photo nette possible sur la carte (cinq par jour) : oui à l'inscription, dit dans la confidentialité, réglable.
      mapPhoto: true,
      ...(body.languages && body.languages.length > 0 ? { languages: [...new Set(body.languages)] } : {}),
      locationConsentAt: body.consents.location ? now : null,
      avatarPath: null,
      inviteCode: await this.freshCode(),
      wordsCode: await this.freshCode(),
      plusUntil: null,
      welcomeSentAt: null,
      createdAt: this.clock.now().toISOString(),
    };
    await this.profiles.create(profile);
    return profile;
  }

  private async freshCode(): Promise<string> {
    for (let i = 0; i < CODE_ATTEMPTS; i++) {
      const code = this.ids.code();
      if (!(await this.profiles.codeTaken(code))) return code;
    }
    throw new Error('aucun code libre trouvé');
  }

  /** Un code d'invitation invalide n'empêche pas l'inscription : il est simplement ignoré. */
  private async joinInviter(userId: string, code: string): Promise<void> {
    const inviter = await this.profiles.findByInviteCode(code);
    // Le compte de revue d'Apple et ses personnes fictives ne se lient jamais à un vrai compte.
    if (!inviter || inviter.id === userId || inviter.reviewWorld) return;
    try {
      await this.createLink.execute({ by: userId, with: inviter.id, notify: inviter.id, via: 'invite' });
    } catch (err) {
      this.logger.warn(`lien d'invitation non créé : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
    }
  }
}

/** Jauges de départ = résultat du quiz, bornées. */
function startingGauges(quiz: Partial<Gauges>): Partial<Gauges> {
  const out: Partial<Gauges> = {};
  for (const k of GAUGE_KEYS) {
    const v = quiz[k];
    if (v !== undefined && v !== 0) out[k] = clampGauge(v);
  }
  return out;
}
