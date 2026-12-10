/**
 * Schéma des liens profonds envoyés à l'app (`APP_LINK_SCHEME`, shared/app-link.ts) : `blowy` en production et en
 * local (toutes les builds publiées le déclarent), `minimoa-dev` en `staging` (« Minimoa Dev ») ; notifications et
 * activités en direct passent par le même helper.
 */
import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';
import type { MemoryPusher } from '../src/integrations/push/memory-pusher';
import { PUSHER } from '../src/integrations/push/pusher';
import { appLink, defaultAppLinkScheme } from '../src/shared/app-link';
import { type TestWorld, onboardBody, startWorld } from './helpers';

describe('liens profonds : schéma selon l’environnement', () => {
  let world: TestWorld | null = null;
  afterEach(async () => {
    await world?.close();
    world = null;
  });

  it('défauts : blowy (production, local), minimoa-dev (staging) ; variable prioritaire ; valeur mal formée refusée', () => {
    expect(defaultAppLinkScheme('production')).toBe('blowy');
    expect(defaultAppLinkScheme('local')).toBe('blowy');
    expect(defaultAppLinkScheme('staging')).toBe('minimoa-dev');
    expect(loadEnv({ BLOWY_ENV: 'local', BLOWY_ADAPTERS: 'memory' }).appLinkScheme).toBe('blowy');
    expect(loadEnv({ BLOWY_ENV: 'local', BLOWY_ADAPTERS: 'memory', APP_LINK_SCHEME: 'minimoa' }).appLinkScheme).toBe('minimoa');
    expect(() => loadEnv({ BLOWY_ENV: 'local', BLOWY_ADAPTERS: 'memory', APP_LINK_SCHEME: 'https://x' })).toThrow();
  });

  it('appLink : remplace seulement le schéma canonique', () => {
    expect(appLink('blowy://plan/abc/chat', 'minimoa-dev')).toBe('minimoa-dev://plan/abc/chat');
    expect(appLink('blowy://chats', 'blowy')).toBe('blowy://chats');
    expect(appLink('https://minimoa.app/p/X', 'minimoa-dev')).toBe('https://minimoa.app/p/X');
  });

  it('une notification envoyée par une API de dev porte minimoa-dev://', async () => {
    world = await startWorld({ APP_LINK_SCHEME: 'minimoa-dev' });
    const pusher = world.app.get<MemoryPusher>(PUSHER);
    const lou = world.client(randomUUID());
    await lou.api.me.onboard(onboardBody({ displayName: 'Lou' }));
    const token = `ExponentPushToken[lou-${lou.id.slice(0, 6)}]`;
    await lou.api.notifications.registerDevice({ token, platform: 'ios', timeZone: 'Europe/Paris' });
    const ava = world.client(randomUUID());
    await ava.api.me.onboard(onboardBody({ displayName: 'Ava' }));
    await ava.api.encounters.wave(lou.id);
    const sent = pusher.outbox.filter((m) => m.to === token);
    expect(sent[0]?.data).toMatchObject({ kind: 'waved', url: 'minimoa-dev://rencontres' });
  });
});
