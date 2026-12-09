/**
 * Plans de démo (local seulement : BLOWY_ENV=local, BLOWY_ADAPTERS=memory, BLOWY_DEMO=1 ; jamais en dev ni en prod) :
 * des lieux `listed` de Paris 3e et quelques plans posés par les personnes de démo pour ce soir et le week-end, avec
 * des places prises. Écrits par les dépôts et `PlanTable` (aucun raccourci sur la confirmation).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { type PlaceKind, type PlanDayChoice, cellOf, minTable, planSchedule } from '@blowy/domain';
import type { Clock } from '../shared/clock';
import type { Ids } from '../shared/ids';
import { CLOCK, IDS } from '../shared/tokens';
import { PlanTable } from '../modules/plans/application/plan-table';
import type { PlacesRepository, PlansRepository, PlanSeatsRepository } from '../modules/plans/ports';
import { PLACES, PLAN_SEATS, PLANS } from '../modules/plans/tokens';
import { DEMO_CHLOE, DEMO_INES, DEMO_JADE, DEMO_LEA, DEMO_NOE, DEMO_SASHA, DEMO_YANIS } from './demo';

const PARIS_3: readonly { name: string; kind: PlaceKind; street: string; lat: number; lng: number }[] = [
  { name: 'Le Petit Zinc', kind: 'bar', street: 'rue de Bretagne', lat: 48.8632, lng: 2.3622 },
  { name: 'Café du Temple', kind: 'cafe', street: 'rue du Temple', lat: 48.864, lng: 2.3585 },
  { name: 'Le Bistrot des Enfants-Rouges', kind: 'bistrot', street: 'rue de Beauce', lat: 48.8628, lng: 2.3632 },
  { name: 'La Table de Turenne', kind: 'restaurant', street: 'rue de Turenne', lat: 48.8611, lng: 2.3649 },
  { name: 'Le Dé à Coudre', kind: 'cafe_jeux', street: 'rue Charlot', lat: 48.8622, lng: 2.3628 },
  { name: 'Square du Temple', kind: 'parc', street: 'rue de Bretagne', lat: 48.8645, lng: 2.3605 },
  { name: 'Musée Carnavalet', kind: 'musee', street: 'rue des Francs-Bourgeois', lat: 48.8575, lng: 2.3625 },
  { name: 'Marché des Enfants-Rouges', kind: 'marche', street: 'rue de Bretagne', lat: 48.8627, lng: 2.3619 },
];

/** Plans de démo : qui pose, où (rang dans PARIS_3), quand, places prises (par ordre d'arrivée). */
const DEMO_PLANS: readonly { host: string; place: number; day: PlanDayChoice; time: string; title: string; capacity: number; guests: string[] }[] = [
  { host: DEMO_LEA, place: 0, day: 'tonight', time: '20:00', title: 'Qui pour refaire le monde (budget : 1 verre)', capacity: 6, guests: [DEMO_SASHA, DEMO_INES, DEMO_YANIS] },
  { host: DEMO_CHLOE, place: 4, day: 'tonight', time: '21:00', title: 'Belote : on est mauvais et on l’assume', capacity: 4, guests: [DEMO_NOE] },
  { host: DEMO_JADE, place: 1, day: 'tonight', time: '19:30', title: 'Un café, deux mots croisés', capacity: 3, guests: [] },
  { host: DEMO_INES, place: 7, day: 'saturday', time: '11:00', title: 'Brocante : on n’achète rien (on achètera tout)', capacity: 5, guests: [DEMO_LEA] },
  { host: DEMO_YANIS, place: 5, day: 'sunday', time: '16:00', title: 'Pétanque sous les platanes', capacity: 6, guests: [] },
];

@Injectable()
export class PlansDemo {
  private readonly logger = new Logger('Démo · plans');

  constructor(
    @Inject(PLACES) private readonly places: PlacesRepository,
    @Inject(PLANS) private readonly plans: PlansRepository,
    @Inject(PLAN_SEATS) private readonly seats: PlanSeatsRepository,
    @Inject(PlanTable) private readonly table: PlanTable,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(IDS) private readonly ids: Ids,
  ) {}

  async seed(): Promise<void> {
    const now = this.clock.now();
    const at = now.toISOString();
    const placeIds: string[] = [];
    for (const [i, p] of PARIS_3.entries()) {
      const added = await this.places.add({
        id: this.ids.uuid(),
        zoneId: 'paris-3',
        city: 'paris',
        name: p.name,
        kind: p.kind,
        street: p.street,
        lat: p.lat,
        lng: p.lng,
        cell: cellOf(p),
        timezone: 'Europe/Paris',
        source: 'team',
        sourceRef: `demo-paris-3-${i}`,
        status: 'listed',
        reviewedAt: at,
        reviewedBy: 'demo@blowy.local',
        createdAt: at,
      });
      placeIds.push(added.id);
    }
    let posed = 0;
    for (const d of DEMO_PLANS) {
      const place = PARIS_3[d.place];
      const placeId = placeIds[d.place];
      if (!place || !placeId) continue;
      // Une heure déjà passée (démarrage tardif) ou un week-end pas encore posable : le plan n'est pas posé.
      const schedule = planSchedule({ now, timeZone: 'Europe/Paris', day: d.day, time: d.time });
      if (!schedule.ok) continue;
      const min = minTable(place.kind, Math.floor(schedule.localStartMinutes / 60));
      const id = this.ids.uuid();
      await this.plans.create({
        id,
        hostId: d.host,
        placeId,
        zoneId: 'paris-3',
        cell: cellOf(place),
        title: d.title,
        startsAt: schedule.startsAt,
        localDay: schedule.localDay,
        timezone: 'Europe/Paris',
        capacity: Math.max(d.capacity, min),
        womenOnly: false,
        minTable: min,
        status: 'open',
        endReason: null,
        seatsVersion: 0,
        titleReview: 'ok',
        titleRisk: 0,
        titleReviewedAt: at,
        titleReviewedBy: 'demo@blowy.local',
        shareCode: null,
        confirmedAt: null,
        endedAt: null,
        afterNotifiedAt: null,
        chatErasedAt: null,
        tookPlace: null,
        reviewWorld: null,
        createdAt: at,
      });
      await this.seats.take(id, d.host, 'host', at);
      for (const g of d.guests) await this.seats.take(id, g, 'guest', at);
      await this.table.settle(id);
      posed += 1;
    }
    this.logger.log(`${PARIS_3.length} lieux de Paris 3e, ${posed} plans`);
  }
}
