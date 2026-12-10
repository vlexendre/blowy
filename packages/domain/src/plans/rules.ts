/**
 * Plans : fenêtres horaires, transitions de statut, quotas (ADR 0001 §1). Pur : l'instant courant (`now`) et le fuseau
 * du lieu sont des paramètres ; `Intl` ne sert qu'à lire la table des fuseaux (déterministe).
 */
import { addDays, daysBetween, type Day } from '../days';
import { mondayOf } from '../growth';
import { entitlements } from '../entitlements';
import { weekdayOf } from '../rituels/week';
import type { MinTable, PlanDayChoice, PlanEndReason, PlanMoment, PlanStatus, SeatStatus } from './model';
import { PLAN_CAPACITY_MAX, PLAN_CAPACITY_MIN, isActiveSeat, isPlanTerminal } from './model';

// ── Heure locale ──────────────────────────────────────────────────────────────
export interface LocalClock {
  day: Day;
  /** Minutes depuis minuit, heure locale (0 à 1439). */
  minutes: number;
  /** 0 = lundi … 6 = dimanche (`weekdayOf`). */
  weekday: number;
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

function parts(at: Date, timeZone: string): { y: number; mo: number; d: number; h: number; mi: number; s: number } {
  const p: Record<string, number> = {};
  for (const x of formatter(timeZone).formatToParts(at)) if (x.type !== 'literal') p[x.type] = Number(x.value);
  return { y: p.year ?? 0, mo: p.month ?? 1, d: p.day ?? 1, h: (p.hour ?? 0) % 24, mi: p.minute ?? 0, s: p.second ?? 0 };
}

/** Jour, minutes et jour de la semaine de l'instant `at` dans le fuseau `timeZone`. */
export function localClock(at: Date, timeZone: string): LocalClock {
  const x = parts(at, timeZone);
  const day = `${String(x.y).padStart(4, '0')}-${String(x.mo).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
  return { day, minutes: x.h * 60 + x.mi, weekday: weekdayOf(day) };
}

/** Décalage du fuseau à l'instant `ms` (millisecondes à ajouter à l'UTC pour obtenir l'heure locale). */
function offsetAt(ms: number, timeZone: string): number {
  const x = parts(new Date(ms), timeZone);
  return Date.UTC(x.y, x.mo - 1, x.d, x.h, x.mi, x.s) - Math.floor(ms / 1000) * 1000;
}

/**
 * Instant d'une heure locale (`minutes` depuis minuit du jour `day`) dans le fuseau `timeZone`. Les heures des plans
 * (9 h à 23 h 30, lendemain 10 h et 12 h) ne tombent jamais dans un changement d'heure (entre 2 h et 3 h).
 */
export function zonedTime(day: Day, minutes: number, timeZone: string): Date {
  const wall = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) + minutes * 60_000;
  const guess = wall - offsetAt(wall, timeZone);
  return new Date(wall - offsetAt(guess, timeZone));
}

/** « 20:30 » → 1230 ; null si la forme n'est pas HH:MM (00:00 à 23:59). */
export function parseClock(hhmm: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

// ── Fenêtres (décidées, ADR §1 et décision 10 du fondateur) ───────────────────
export const PLAN_WINDOWS = {
  /** « Ce soir » : début le jour même entre 17 h et 23 h 30. */
  tonight: { from: 17 * 60, to: 23 * 60 + 30 },
  /** « Ce week-end » : samedi ou dimanche qui vient, début entre 9 h et 23 h 30, posable à partir du jeudi. */
  weekend: { from: 9 * 60, to: 23 * 60 + 30, posableFromWeekday: 3 /* jeudi (0 = lundi) */ },
  /** Un plan se pose au moins 90 min avant son heure. */
  leadMinutes: 90,
  /** Un plan non confirmé est retiré 60 min avant son heure (`expired`). */
  expireBeforeMinutes: 60,
  /** Un plan confirmé est fini 3 h après son heure (`ended`). */
  endAfterMinutes: 180,
  /** Le lendemain à 10 h (heure du lieu) : « C’était comment ? ». */
  afterHour: 10,
  /** Le lendemain à 12 h (heure du lieu) : le chat s'efface. */
  chatEraseHour: 12,
  /** Jours où la feuille du lendemain reste ouverte (ressenti, bonjours). */
  afterOpenDays: 7,
} as const;

const SATURDAY = 5;
const SUNDAY = 6;

export type ScheduleRefusal =
  /** Heure hors de la fenêtre du moment choisi. */
  | 'outside_window'
  /** Week-end pas encore posable (avant jeudi) ou déjà passé. */
  | 'weekend_closed'
  /** Moins de 90 min avant l'heure. */
  | 'too_late'
  /** Heure illisible. */
  | 'invalid_time';

export type Schedule = { ok: true; localDay: Day; startsAt: string; localStartMinutes: number } | { ok: false; reason: ScheduleRefusal };

/** Jour visé par un choix « Ce soir », « Samedi », « Dimanche » vu le jour local ; null si le week-end n'est pas posable. */
export function targetDay(choice: PlanDayChoice, today: Day): Day | null {
  if (choice === 'tonight') return today;
  const wd = weekdayOf(today);
  if (wd < PLAN_WINDOWS.weekend.posableFromWeekday) return null;
  // Le week-end « qui vient » : samedi ou dimanche de cette semaine, pas avant aujourd'hui (le dimanche : dimanche seul).
  const want = choice === 'saturday' ? SATURDAY : SUNDAY;
  return want >= wd ? addDays(today, want - wd) : null;
}

/** Quand peut-on poser ce plan ? `now` : instant courant ; `timeZone` : celui du lieu. */
export function planSchedule(i: { now: Date; timeZone: string; day: PlanDayChoice; time: string }): Schedule {
  const minutes = parseClock(i.time);
  if (minutes === null) return { ok: false, reason: 'invalid_time' };
  const today = localClock(i.now, i.timeZone).day;
  const localDay = targetDay(i.day, today);
  if (localDay === null) return { ok: false, reason: 'weekend_closed' };
  const w = i.day === 'tonight' ? PLAN_WINDOWS.tonight : PLAN_WINDOWS.weekend;
  if (minutes < w.from || minutes > w.to) return { ok: false, reason: 'outside_window' };
  const startsAt = zonedTime(localDay, minutes, i.timeZone);
  if (startsAt.getTime() - i.now.getTime() < PLAN_WINDOWS.leadMinutes * 60_000) return { ok: false, reason: 'too_late' };
  return { ok: true, localDay, startsAt: startsAt.toISOString(), localStartMinutes: minutes };
}

/**
 * Moment d'un plan vu à l'instant `now` : « ce soir » si c'est aujourd'hui (heure du lieu) et à partir de 17 h ;
 * « ce week-end » s'il tombe le samedi ou le dimanche qui vient ; null sinon (passé, ou plus tard).
 */
export function planMoment(plan: { startsAt: string; timezone: string }, now: Date): PlanMoment | null {
  const start = localClock(new Date(plan.startsAt), plan.timezone);
  const today = localClock(now, plan.timezone).day;
  const ahead = daysBetween(today, start.day);
  if (ahead < 0) return null;
  if (ahead === 0 && start.minutes >= PLAN_WINDOWS.tonight.from) return 'tonight';
  const sundayAhead = SUNDAY - weekdayOf(today);
  return (start.weekday === SATURDAY || start.weekday === SUNDAY) && ahead <= sundayAhead ? 'weekend' : null;
}

const plusMinutes = (iso: string, minutes: number): string => new Date(Date.parse(iso) + minutes * 60_000).toISOString();
/** Heure à laquelle un plan non confirmé est retiré. */
export const planExpiresAt = (startsAt: string): string => plusMinutes(startsAt, -PLAN_WINDOWS.expireBeforeMinutes);
/** Heure à laquelle un plan confirmé est fini. */
export const planEndsAt = (startsAt: string): string => plusMinutes(startsAt, PLAN_WINDOWS.endAfterMinutes);
/** On peut s'asseoir jusqu'à l'heure du plan (exclue). */
export const canStillSit = (startsAt: string, now: Date): boolean => now.getTime() < Date.parse(startsAt);
/** Le lendemain du plan à 12 h, heure du lieu : les messages du chat sont supprimés. */
export const chatErasesAt = (localDay: Day, timeZone: string): string =>
  zonedTime(addDays(localDay, 1), PLAN_WINDOWS.chatEraseHour * 60, timeZone).toISOString();
/** Le lendemain du plan à 10 h, heure du lieu : « C’était comment ? ». */
export const afterDueAt = (localDay: Day, timeZone: string): string =>
  zonedTime(addDays(localDay, 1), PLAN_WINDOWS.afterHour * 60, timeZone).toISOString();
/** Le chat est-il ouvert ? (places confirmées seulement, vérifié ailleurs) */
export const chatOpen = (localDay: Day, timeZone: string, now: Date): boolean => now.getTime() < Date.parse(chatErasesAt(localDay, timeZone));

// ── Capacité ──────────────────────────────────────────────────────────────────
/** Capacité permise : 2 à 6, et jamais sous le seuil de confirmation du lieu (sinon le plan ne pourrait pas se confirmer). */
export const capacityAllowed = (capacity: number, min: MinTable): boolean =>
  Number.isInteger(capacity) && capacity >= PLAN_CAPACITY_MIN && capacity <= PLAN_CAPACITY_MAX && capacity >= min;
/** Places prises (en attente ou confirmées, qui pose comprise). */
export const seatsTaken = (seats: readonly { status: SeatStatus }[]): number => seats.filter((s) => isActiveSeat(s.status)).length;
export const isFull = (capacity: number, seats: readonly { status: SeatStatus }[]): boolean => seatsTaken(seats) >= capacity;

// ── Transitions de statut ─────────────────────────────────────────────────────
export type PlanTransition =
  /** La tablée vient de changer (arrivée, départ, retrait) : `confirmable` = `confirmedSeats` n'est pas vide. */
  | { kind: 'table'; confirmable: boolean; confirmedActive: number; now: Date }
  /** Passage du minuteur. */
  | { kind: 'tick'; now: Date }
  /** Qui pose annule son plan. */
  | { kind: 'host_cancel' }
  /** Qui pose est supprimé ou suspendu. */
  | { kind: 'host_gone' }
  /** Modération : titre, lieu, signalements. */
  | { kind: 'moderation' };

export interface PlanStatusChange {
  status: PlanStatus;
  /** Raison de fin quand le plan vient de s'arrêter, sinon null. */
  endReason: PlanEndReason | null;
  changed: boolean;
}

/** Statut suivant d'un plan. Les statuts terminaux ne bougent plus. */
export function nextPlanStatus(plan: { status: PlanStatus; startsAt: string }, t: PlanTransition): PlanStatusChange {
  const same: PlanStatusChange = { status: plan.status, endReason: null, changed: false };
  const to = (status: PlanStatus, endReason: PlanEndReason | null): PlanStatusChange => ({ status, endReason, changed: true });
  if (isPlanTerminal(plan.status)) return same;
  const start = Date.parse(plan.startsAt);
  switch (t.kind) {
    case 'host_cancel':
      return to('cancelled', 'host_cancelled');
    case 'host_gone':
      return to('cancelled', 'host_gone');
    case 'moderation':
      return to('removed', 'moderation');
    case 'table':
      if (plan.status === 'open') return t.confirmable && t.now.getTime() < start ? to('confirmed', null) : same;
      // Confirmé : une tablée qui retombe sous 2 avant l'heure est annulée ; après l'heure, elle a eu lieu ou pas.
      return t.confirmedActive < 2 && t.now.getTime() < start ? to('cancelled', 'table_dropped') : same;
    case 'tick':
      if (plan.status === 'open')
        return t.now.getTime() >= start - PLAN_WINDOWS.expireBeforeMinutes * 60_000 ? to('expired', 'not_enough') : same;
      return t.now.getTime() >= start + PLAN_WINDOWS.endAfterMinutes * 60_000 ? to('ended', 'over') : same;
  }
}

// ── Quotas ────────────────────────────────────────────────────────────────────
/**
 * Validés par le fondateur (à revoir 30 jours après l'arrivée des ambassadeurs). Le rythme des plans posés et le nombre
 * de personnes du jour viennent de `entitlements(plus)`.
 */
export const PLAN_LIMITS = {
  /** Plans rejoints par jour de plan, qui pose compris. */
  seatsPerPlanDay: 2,
  /** Jamais deux plans à moins de 2 h d'écart. */
  minGapMinutes: 120,
} as const;

export interface PosedPlan {
  /** Jour (local) où le plan a été posé. */
  posedOn: Day;
  status: PlanStatus;
  /** Quelqu'un d'autre que qui pose s'est-il assis (même parti depuis) ? */
  hadGuest: boolean;
}

/** Un plan `expired`, ou annulé avant toute arrivée, ne consomme pas le quota. */
export const consumesPoseQuota = (p: Pick<PosedPlan, 'status' | 'hadGuest'>): boolean =>
  !(p.status === 'expired' || (p.status === 'cancelled' && !p.hadGuest));

/**
 * Peut-on poser un plan aujourd'hui ? Gratuit : 1 par semaine (lundi → dimanche) ; Minimoa+ : 1 par jour.
 * `nextOn` : premier jour où ce sera de nouveau possible (null si c'est possible maintenant).
 */
export function canPose(i: { plus: boolean; today: Day; posed: readonly PosedPlan[] }): { allowed: boolean; nextOn: Day | null } {
  const period = entitlements(i.plus).plansPosed;
  const from = period === 'week' ? mondayOf(i.today) : i.today;
  const nextOn = period === 'week' ? addDays(from, 7) : addDays(i.today, 1);
  const used = i.posed.filter((p) => p.posedOn >= from && p.posedOn < nextOn && consumesPoseQuota(p)).length;
  return used >= 1 ? { allowed: false, nextOn } : { allowed: true, nextOn: null };
}

export interface MySeatOnPlan {
  planId: string;
  localDay: Day;
  startsAt: string;
  planStatus: PlanStatus;
  seatStatus: SeatStatus;
}

export type SitRefusal = 'day_limit' | 'too_close';

/**
 * Peut-on s'asseoir (ou poser, qui pose compte une place) à ce plan, vu ses autres places ? 2 plans par jour de plan au
 * plus, jamais deux plans à moins de 2 h d'écart. Ne comptent que les places actives de plans vivants ou finis.
 */
export function canSit(i: { plan: { id: string; localDay: Day; startsAt: string }; mine: readonly MySeatOnPlan[] }): { allowed: true } | { allowed: false; reason: SitRefusal } {
  const others = i.mine.filter(
    (s) => s.planId !== i.plan.id && isActiveSeat(s.seatStatus) && (s.planStatus === 'open' || s.planStatus === 'confirmed' || s.planStatus === 'ended'),
  );
  const start = Date.parse(i.plan.startsAt);
  if (others.some((s) => Math.abs(Date.parse(s.startsAt) - start) < PLAN_LIMITS.minGapMinutes * 60_000)) return { allowed: false, reason: 'too_close' };
  if (others.filter((s) => s.localDay === i.plan.localDay).length >= PLAN_LIMITS.seatsPerPlanDay) return { allowed: false, reason: 'day_limit' };
  return { allowed: true };
}

/** Conservation (ADR §11) : un plan, son titre et ses places sont supprimés 24 mois (730 jours) après son jour. */
export const PLAN_KEEP_DAYS = 730;
