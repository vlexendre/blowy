import { Inject, Injectable } from '@nestjs/common';
import { labels, textOf } from '@blowy/content';
import { CARE_EFFECTS, type CareAction, applyCare, canCare, careDayDelta, dayOf, parisHourOf, starsForCare } from '@blowy/domain';
import type { Clock } from '../../../shared/clock';
import { DomainError } from '../../../shared/errors';
import { CLOCK, PETS } from '../../../shared/tokens';
import type { PetsRepository } from '../ports';
import type { CareDaysRepository } from '../../seance/ports';
import { CARE_DAYS } from '../../seance/tokens';
import { PetCharacter } from './pet-character';

/**
 * S'occuper de son pet : le geste comble un besoin (refusé s'il est déjà comblé), fait bouger le caractère
 * (événement `care_*`) et compte un jour de soin, une seule fois par jour. Rend les étoiles gagnées (10 au premier geste
 * de ce type du jour, sinon 0 : `starsForCare`, compté sur les événements `care_*` du jour).
 */
@Injectable()
export class CarePet {
  constructor(
    @Inject(PetCharacter) private readonly character: PetCharacter,
    @Inject(PETS) private readonly pets: PetsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CARE_DAYS) private readonly careDays: CareDaysRepository,
  ) {}

  async execute(ownerId: string, action: CareAction): Promise<{ starsEarned: number }> {
    const pet = await this.character.load(ownerId);
    if (!canCare(pet.needs, action)) throw new DomainError('already_done', textOf(labels, (t) => t.careLabel[action]?.refused ?? ''));
    const now = this.clock.now();
    const today = dayOf(now);
    const sameToday = await this.character.countToday(pet.id, CARE_EFFECTS[action].event);
    await this.pets.saveNeeds(pet.id, applyCare(pet.needs, action), now.toISOString());
    if (pet.lastCareOn !== today) await this.pets.save({ ...pet, careDays: pet.careDays + 1, lastCareOn: today });
    await this.character.apply(ownerId, CARE_EFFECTS[action].event);
    // Signaux de soin (ADR C3, toutes builds) : le geste, sa tranche horaire (Paris : les cinq villes y sont), « devance ».
    await this.careDays.add(ownerId, today, careDayDelta(action, pet.needs, parisHourOf(now)));
    return { starsEarned: starsForCare(action, sameToday) };
  }
}
