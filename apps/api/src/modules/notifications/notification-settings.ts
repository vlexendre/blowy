/** Réglages des notifications d'une personne : lecture (avec valeurs par défaut), mise à jour, appareils. */
import { Inject, Injectable } from '@nestjs/common';
import { notificationKindLabel, plansText } from '@blowy/content';
import {
  DEFAULT_MORNING_HOUR,
  DEFAULT_NOTIFICATION_TIMEZONE,
  NOTIFICATION_CATEGORIES,
  MANDATORY_KINDS,
  NOTIFICATION_DAILY_CAP,
  NOTIFICATION_KINDS,
  PUBLIC_NOTIFICATION_KINDS,
  type PublicNotificationKind,
  type NotificationKindKey,
  QUIET_END_HOUR,
  QUIET_START_HOUR,
  isMandatory,
  isValidTimeZone,
  nextLocalHour,
} from '@blowy/domain';
import type { Env } from '../../config/env';
import { CACHE, type Cache } from '../../shared/cache';
import { clientApp } from '../../shared/client-app';
import { isLean } from '../../shared/lean-build';
import { hasPlans } from '../../shared/plans-build';
import type { Clock } from '../../shared/clock';
import { DomainError, errorText } from '../../shared/errors';
import { CLOCK, ENV, PROFILES } from '../../shared/tokens';
import type { ProfilesRepository } from '../me/ports';
import { type DevicesRepository, NOTIFICATION_SETTINGS, type NotificationSettingsRecord, type NotificationSettingsRepository, PUSH_DEVICES } from './ports';

const TTL_MS = 60_000;

export interface SettingsView {
  kinds: Record<PublicNotificationKind, boolean>;
  morningHour: number;
  timeZone: string;
  quietHours: { start: typeof QUIET_START_HOUR; end: typeof QUIET_END_HOUR };
  dailyCap: typeof NOTIFICATION_DAILY_CAP;
  labels: Record<PublicNotificationKind, string>;
  hasDevice: boolean;
  marketing: boolean;
  mandatory: PublicNotificationKind[];
  league: boolean;
  leagueLabel: string;
  /** Builds « Plans » seulement. */
  plans?: boolean;
  plansLabel?: string;
  planChat?: boolean;
  planChatLabel?: string;
  planFeatured?: boolean;
  planFeaturedLabel?: string;
}

/** Les deux interrupteurs des plans : chacun coupe ou rétablit tous les types de sa catégorie. */
const PLAN_SWITCHES = { plans: NOTIFICATION_CATEGORIES.plan, planChat: NOTIFICATION_CATEGORIES.plan_chat, planFeatured: NOTIFICATION_CATEGORIES.plan_featured } as const;

@Injectable()
export class NotificationSettings {
  constructor(
    @Inject(NOTIFICATION_SETTINGS) private readonly repo: NotificationSettingsRepository,
    @Inject(PUSH_DEVICES) private readonly devices: DevicesRepository,
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(CACHE) private readonly cache: Cache,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Réglages enregistrés ou par défaut (mis en cache une minute). */
  async resolve(userId: string): Promise<NotificationSettingsRecord> {
    return this.cache.wrap(`notif:settings:${userId}`, TTL_MS, async () => (await this.repo.get(userId)) ?? this.defaults(userId));
  }

  /** Réglages de plusieurs personnes d'un coup (minuteur), valeurs par défaut pour qui n'a rien réglé. */
  async resolveMany(userIds: readonly string[]): Promise<Map<string, NotificationSettingsRecord>> {
    const found = new Map((await this.repo.forUsers(userIds)).map((s) => [s.userId, s]));
    return new Map(userIds.map((id) => [id, found.get(id) ?? this.defaults(id)]));
  }

  async view(userId: string): Promise<SettingsView> {
    const [s, devices, profile] = await Promise.all([this.resolve(userId), this.devices.forUser(userId), this.profiles.findById(userId)]);
    const lang = profile?.locale ?? 'fr';
    const kinds = Object.fromEntries(PUBLIC_NOTIFICATION_KINDS.map((k) => [k, isMandatory(k) || !s.disabledKinds.includes(k)])) as Record<PublicNotificationKind, boolean>;
    const labels = Object.fromEntries(PUBLIC_NOTIFICATION_KINDS.map((k) => [k, notificationKindLabel(lang, k)])) as Record<PublicNotificationKind, string>;
    return {
      kinds,
      morningHour: s.morningHour,
      timeZone: s.timeZone,
      quietHours: { start: QUIET_START_HOUR, end: QUIET_END_HOUR },
      dailyCap: NOTIFICATION_DAILY_CAP,
      labels,
      hasDevice: devices.some((d) => d.kind === 'expo'),
      marketing: s.marketingOptInAt !== null,
      mandatory: MANDATORY_KINDS.filter((k): k is PublicNotificationKind => k !== 'league'),
      league: !s.disabledKinds.includes('league'),
      leagueLabel: notificationKindLabel(lang, 'league'),
      // Plans : seulement pour une build qui les connaît (les anciennes n'en reçoivent jamais), et plus pour une build
      // « une idée », qui n'a plus de plans (shared/lean-build.ts).
      ...(hasPlans(this.env.appVersions) && !isLean(this.env.appVersions)
        ? {
            plans: PLAN_SWITCHES.plans.some((k) => !s.disabledKinds.includes(k)),
            plansLabel: plansText.in(lang).notify.plans,
            planChat: PLAN_SWITCHES.planChat.some((k) => !s.disabledKinds.includes(k)),
            planChatLabel: plansText.in(lang).notify.planChat,
            planFeatured: PLAN_SWITCHES.planFeatured.some((k) => !s.disabledKinds.includes(k)),
            planFeaturedLabel: notificationKindLabel(lang, 'plan_featured'),
          }
        : {}),
    };
  }

  async update(userId: string, patch: { kinds?: Partial<Record<NotificationKindKey, boolean>>; morningHour?: number; timeZone?: string; marketing?: boolean; league?: boolean; plans?: boolean; planChat?: boolean; planFeatured?: boolean }): Promise<SettingsView> {
    if (patch.timeZone !== undefined && !isValidTimeZone(patch.timeZone)) throw new DomainError('invalid', errorText('unknownTimeZone'));
    const current = await this.resolve(userId);
    const disabled = new Set(current.disabledKinds);
    for (const [k, on] of Object.entries(patch.kinds ?? {}) as [NotificationKindKey, boolean | undefined][]) {
      if (on === true || isMandatory(k)) disabled.delete(k);
      else if (on === false) disabled.add(k);
    }
    if (patch.league === true) disabled.delete('league');
    else if (patch.league === false) disabled.add('league');
    for (const sw of ['plans', 'planChat', 'planFeatured'] as const) {
      const on = patch[sw];
      if (on === undefined) continue;
      for (const k of PLAN_SWITCHES[sw]) {
        if (on) disabled.delete(k);
        else disabled.add(k);
      }
    }
    const now = this.clock.now().toISOString();
    // Accord marketing : daté à l'activation (preuve), effacé au retrait.
    const marketingOptInAt = patch.marketing === undefined ? current.marketingOptInAt : patch.marketing ? (current.marketingOptInAt ?? now) : null;
    const next = this.withMorning({
      ...current,
      disabledKinds: NOTIFICATION_KINDS.filter((k) => disabled.has(k)),
      morningHour: patch.morningHour ?? current.morningHour,
      timeZone: patch.timeZone ?? current.timeZone,
      marketingOptInAt,
      updatedAt: now,
    }, (await this.devices.forUser(userId)).length > 0);
    await this.save(next);
    return this.view(userId);
  }

  /** Refuse une personne pas encore inscrite (`not_onboarded`). */
  async requireProfile(userId: string): Promise<void> {
    if (!(await this.profiles.findById(userId))) throw new DomainError('not_onboarded');
  }

  /** Enregistre l'appareil et le fuseau (appelé à chaque ouverture de l'app). */
  async registerDevice(userId: string, input: { token: string; platform: 'ios' | 'android'; timeZone: string }): Promise<SettingsView> {
    if (!(await this.profiles.findById(userId))) throw new DomainError('not_onboarded');
    const now = this.clock.now().toISOString();
    // Build de l'app qui s'enregistre (notifications des plans : seulement vers une build qui les lit).
    const client = clientApp();
    const appBuild = client.platform === input.platform ? client.build : null;
    await this.devices.upsert({ token: input.token, userId, platform: input.platform, kind: 'expo', createdAt: now, lastSeenAt: now, disabledAt: null, appBuild });
    const current = await this.resolve(userId);
    const timeZone = isValidTimeZone(input.timeZone) ? input.timeZone : current.timeZone;
    await this.save(this.withMorning({ ...current, timeZone, updatedAt: now }, true, current.timeZone !== timeZone));
    return this.view(userId);
  }

  async removeDevice(userId: string, token: string): Promise<void> {
    await this.devices.remove(token, userId);
    if ((await this.devices.forUser(userId)).length === 0) {
      const current = await this.resolve(userId);
      await this.save({ ...current, nextMorningAt: null, updatedAt: this.clock.now().toISOString() });
    }
  }

  /** Après l'envoi du matin : le prochain est demain à la même heure locale. */
  async scheduleNextMorning(s: NotificationSettingsRecord, after: Date): Promise<void> {
    await this.save({ ...s, nextMorningAt: nextLocalHour(after, s.timeZone, s.morningHour).toISOString() });
  }

  private defaults(userId: string): NotificationSettingsRecord {
    return { userId, timeZone: DEFAULT_NOTIFICATION_TIMEZONE, morningHour: DEFAULT_MORNING_HOUR, disabledKinds: [], nextMorningAt: null, marketingOptInAt: null, updatedAt: this.clock.now().toISOString() };
  }

  /** Recalcule le prochain envoi du matin (rien sans appareil ou défi coupé). */
  private withMorning(s: NotificationSettingsRecord, hasDevice: boolean, force = true): NotificationSettingsRecord {
    if (!hasDevice || s.disabledKinds.includes('daily_challenge')) return { ...s, nextMorningAt: null };
    if (!force && s.nextMorningAt !== null) return s;
    return { ...s, nextMorningAt: nextLocalHour(this.clock.now(), s.timeZone, s.morningHour).toISOString() };
  }

  private async save(s: NotificationSettingsRecord): Promise<void> {
    await this.repo.save(s);
    await this.cache.delete(`notif:settings:${s.userId}`);
  }
}
