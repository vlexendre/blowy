/**
 * Plans (docs/adr/0001-plans.md, V7-Quartier, V7-Plan, V7-Poser…) : ce qui se calcule sans écran ni réseau. Pur : ni
 * horloge, ni aléa (l'instant courant arrive en paramètre). Les textes vivent dans `src/locales/plans.ts`.
 */
import type { MyPlan, PlanCard, PlanDetail, PlanSeat, PlansHome } from '@blowy/contract';
import { dayOf, PLAN_CAPACITY_MAX, PLAN_CAPACITY_MIN, PLAN_DAY_CHOICES, PLAN_WINDOWS, type PlaceKind, type PlanDayChoice, planSchedule, targetDay } from '@blowy/domain';
import type { ObjetName } from '@blowy/ui';

/** Fuseau des cinq villes du lancement (le serveur rend des instants UTC ; l'heure se lit à l'heure du lieu). */
export const PLAN_TIMEZONE = 'Europe/Paris';

/** Vignette d'un plan : un objet réel par type de lieu (§9.16). */
export const PLACE_OBJET: Record<PlaceKind, ObjetName> = {
  bar: 'verre',
  bistrot: 'assiette',
  cafe: 'cafe',
  restaurant: 'assiette',
  cafe_jeux: 'de',
  cinema: 'ticket',
  musee: 'lampe',
  marche: 'croissant',
  parc: 'plan',
  place: 'punaise',
  balade: 'plan',
};

/** Heure et minute à l'heure du lieu (« 20 h », « 20 h 30 » se composent dans la langue). */
export function localClock(iso: string, timeZone: string = PLAN_TIMEZONE): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso));
  const read = (type: 'hour' | 'minute') => Number(parts.find((p) => p.type === type)?.value ?? '0');
  return { hour: read('hour') % 24, minute: read('minute') };
}

/** Jour de la semaine à l'heure du lieu (0 dimanche … 6 samedi). */
export function localWeekday(iso: string, timeZone: string = PLAN_TIMEZONE): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(new Date(iso));
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name);
}

/** Le jour d'un plan vu d'aujourd'hui : ce soir, ou le jour du week-end. */
export type PlanDayLabel = { kind: 'tonight' } | { kind: 'weekday'; weekday: number };
export function planDay(card: Pick<PlanCard, 'moment' | 'startsAt'>): PlanDayLabel {
  return card.moment === 'tonight' ? { kind: 'tonight' } : { kind: 'weekday', weekday: localWeekday(card.startsAt) };
}

/** Une place de la tablée, ou une place libre (cercle pointillé, et rien d'autre). */
export type SeatSlot = { free: false; seat: PlanSeat } | { free: true; key: string };
export function seatSlots(seats: readonly PlanSeat[], capacity: number): SeatSlot[] {
  const taken: SeatSlot[] = seats.slice(0, capacity).map((seat) => ({ free: false, seat }));
  const free: SeatSlot[] = Array.from({ length: Math.max(0, capacity - taken.length) }, (_, i) => ({ free: true, key: `libre-${i}` }));
  return [...taken, ...free];
}

/** Qui pose ce plan (son prénom est toujours donné), null sinon. */
export const hostSeat = (seats: readonly PlanSeat[]): PlanSeat | null => seats.find((s) => s.host) ?? null;

/**
 * L'état du Quartier (V7-Quartier) : sans position (« Activer »), hors des cinq villes (« Pas encore dans ta ville »),
 * vide (« Rien ce soir »), ou des plans.
 */
export type QuartierState = 'noLocation' | 'outside' | 'empty' | 'plans';
export function quartierState(home: Pick<PlansHome, 'cityOpen' | 'plans' | 'mine'>, hasZone: boolean, ownCity: boolean): QuartierState {
  if (!hasZone) return 'noLocation';
  if (!home.cityOpen && ownCity) return 'outside';
  return home.plans.length === 0 && home.mine.length === 0 ? 'empty' : 'plans';
}

/** Mes plans encore vivants (posés ou rejoints), par heure. */
export function livePlans<T extends Pick<MyPlan, 'status' | 'startsAt'>>(mine: readonly T[]): T[] {
  return mine.filter((p) => p.status === 'open' || p.status === 'confirmed').sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/**
 * Toutes les épingles de la carte : mes plans d'abord (ils restent visibles même s'ils ne sont pas dans la liste du
 * moment), puis les autres, sans doublon.
 */
export function mapPlans(home: Pick<PlansHome, 'plans' | 'mine' | 'moment'>): PlanCard[] {
  const seen = new Set<string>();
  const out: PlanCard[] = [];
  for (const p of [...livePlans(home.mine).filter((m) => m.moment === home.moment), ...home.plans]) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  return out;
}

/** Ce que la fiche montre en bas (un seul bouton principal) selon ma place et l'état du plan. */
export type PlanFooter =
  | { kind: 'join' }
  | { kind: 'full' }
  | { kind: 'pending' }
  | { kind: 'host' }
  | { kind: 'chat' }
  | { kind: 'over' };
export function planFooter(plan: Pick<PlanDetail, 'my' | 'status' | 'seatsTaken' | 'capacity' | 'chat'>): PlanFooter {
  if (plan.status !== 'open' && plan.status !== 'confirmed') return { kind: 'over' };
  if (plan.my === 'none') return plan.seatsTaken >= plan.capacity ? { kind: 'full' } : { kind: 'join' };
  if (plan.my === 'confirmed' || (plan.my === 'host' && plan.status === 'confirmed')) return { kind: 'chat' };
  if (plan.my === 'host') return { kind: 'host' };
  return { kind: 'pending' };
}

/** Bornes de la tablée à l'écran « Poser » (qui pose comprise). */
export const clampCapacity = (n: number): number => Math.min(PLAN_CAPACITY_MAX, Math.max(PLAN_CAPACITY_MIN, Math.round(n)));

/** Les jours qu'on peut choisir maintenant (« Ce soir » ; samedi et dimanche à partir du jeudi), d'après le domaine. */
export function poseDays(now: Date, timeZone: string = PLAN_TIMEZONE): PlanDayChoice[] {
  const today = dayOf(now, timeZone);
  return PLAN_DAY_CHOICES.filter((d) => d === 'tonight' || targetDay(d, today) !== null).filter((d) => poseTimes(now, d, timeZone).length > 0);
}

/** Heures possibles pour ce jour, par pas de 30 min (« 20:30 ») : dans la fenêtre et au moins 1 h 30 à l'avance. */
export function poseTimes(now: Date, day: PlanDayChoice, timeZone: string = PLAN_TIMEZONE): string[] {
  const w = day === 'tonight' ? PLAN_WINDOWS.tonight : PLAN_WINDOWS.weekend;
  const out: string[] = [];
  for (let m = w.from; m <= w.to; m += 30) {
    const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    if (planSchedule({ now, timeZone, day, time }).ok) out.push(time);
  }
  return out;
}

/** Heure proposée d'abord : 20 h si possible, sinon la première possible. */
export const defaultTime = (times: readonly string[]): string | null => (times.includes('20:00') ? '20:00' : (times[0] ?? null));

/** « 20:30 » → { hour: 20, minute: 30 }. */
export function parseTime(t: string): { hour: number; minute: number } {
  const [h, m] = t.split(':');
  return { hour: Number(h ?? 0), minute: Number(m ?? 0) };
}

/** Le chat du plan s'efface le lendemain à midi : reste-t-il moins d'une heure ? (bandeau « s'efface bientôt »). */
export const erasesSoon = (erasesAt: string, now: number): boolean => Date.parse(erasesAt) - now < 3600_000;

/** Une ville du choix du Quartier, quelle que soit la version de l'API. */
export interface CityChoice {
  id: string;
  name: string;
  mine: boolean;
  open: boolean;
}

/**
 * Les villes de la feuille : `openCities` (toutes les villes ouvertes, liste dynamique) ; sinon, ancienne API, les
 * cinq de `cities`. `legacy` : demander une ville avec `?city=` plutôt que `?cityId=`.
 */
export function cityChoices(h: { cities: readonly { id: string; name: string; mine: boolean; open: boolean }[]; openCities?: readonly CityChoice[] }): { list: CityChoice[]; legacy: boolean } {
  return h.openCities?.length ? { list: [...h.openCities], legacy: false } : { list: h.cities.map((c) => ({ id: c.id, name: c.name, mine: c.mine, open: c.open })), legacy: true };
}
