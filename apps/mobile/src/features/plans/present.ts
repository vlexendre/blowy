/**
 * Ce que les écrans des plans écrivent à partir des données de l'API (lignes d'info, visages, libellés lus).
 * Une ligne d'info a deux faits au plus (« 20 h · Un bar ») ; le lieu se coupe avant l'heure, jamais l'inverse.
 */
import type { PlanCard, PlanDetail, PlanSeat } from '@blowy/contract';
import type { SeatFace } from '@blowy/ui';

import { plans as t } from '@/locales/plans';

import { localClock, planDay, seatSlots } from './logic';

/** « 20 h », « Samedi 15 h ». */
export function whenLabel(card: Pick<PlanCard, 'moment' | 'startsAt'>, withTonight = false): string {
  const { hour, minute } = localClock(card.startsAt);
  const time = t.clock(hour, minute);
  const day = planDay(card);
  if (day.kind === 'tonight') return withTonight ? `${t.tonight} · ${time}` : time;
  return `${t.weekday(day.weekday)} ${time}`;
}

/** Ligne d'info d'une épingle ou d'une ligne de liste : « 20 h · Un bar », « 21 h · Entre filles ». */
export function planInfo(card: Pick<PlanCard, 'moment' | 'startsAt' | 'womenOnly' | 'place'>): string {
  return `${whenLabel(card)} · ${card.womenOnly ? t.womenOnly : t.kindA[card.place.kind]}`;
}

/** Ligne d'info de la fiche : « Ce soir · 20 h · Un bar », le nom du lieu une fois la place confirmée. */
export function detailInfo(plan: Pick<PlanDetail, 'moment' | 'startsAt' | 'place' | 'venue'>): string {
  return `${whenLabel(plan, true)} · ${plan.venue?.name ?? t.kindA[plan.place.kind]}`;
}

/** Les places en visages, dans l'ordre d'arrivée, puis les places libres. */
export function seatFaces(seats: readonly PlanSeat[], capacity: number, withNames = false): SeatFace[] {
  return seatSlots(seats, capacity).map((s) =>
    s.free
      ? { key: s.key, free: true as const }
      : { key: s.seat.key, face: s.seat.face, uri: s.seat.avatarUrl, pet: s.seat.pet, name: withNames ? s.seat.displayName : null },
  );
}

/** Pile d'une carte : les visages flous des places prises (`faces`, sans prénom), puis les places libres. */
export function cardFaces(card: Pick<PlanCard, 'seatsTaken' | 'capacity' | 'id' | 'faces'>): SeatFace[] {
  const faces = card.faces ?? [];
  const taken = Math.min(card.seatsTaken, card.capacity);
  return Array.from({ length: card.capacity }, (_, i) => {
    const f = faces[i];
    if (i >= taken) return { key: `${card.id}-libre-${i}`, free: true as const };
    // Une API d'avant `faces` : la place se lit sans visage (jamais un visage inventé).
    return f ? { key: `${card.id}-${i}`, face: f.face, uri: f.avatarUrl, pet: f.pet } : { key: `${card.id}-${i}`, anonymous: true as const };
  });
}
