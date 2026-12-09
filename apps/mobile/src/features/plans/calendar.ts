/**
 * « Calendrier » (V7-Confirme) : l'interface du système pour ajouter le plan au calendrier
 * (`createEventInCalendarAsync`) : aucune demande d'accès au calendrier, la personne valide elle-même.
 * Rien sur le web (le bouton n'y est pas proposé).
 */
import type { PlanDetail } from '@blowy/contract';
import { Platform } from 'react-native';

export const calendarAvailable = Platform.OS === 'ios' || Platform.OS === 'android';

/** Durée posée dans le calendrier : 3 h (la fin d'un plan confirmé, `PLAN_WINDOWS.endAfterMinutes`). */
const DURATION_MS = 3 * 3600_000;

export async function addPlanToCalendar(plan: Pick<PlanDetail, 'title' | 'startsAt' | 'venue'>): Promise<boolean> {
  if (!calendarAvailable) return false;
  try {
    const { createEventInCalendarAsync } = await import('expo-calendar/legacy');
    const start = new Date(plan.startsAt);
    const result = await createEventInCalendarAsync({
      title: plan.title,
      startDate: start,
      endDate: new Date(start.getTime() + DURATION_MS),
      location: plan.venue ? [plan.venue.name, plan.venue.street].filter(Boolean).join(', ') : undefined,
    });
    return result.action === 'saved';
  } catch {
    return false;
  }
}
