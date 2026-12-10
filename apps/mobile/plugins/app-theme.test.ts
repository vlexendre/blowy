/**
 * L'app suit le mode clair / sombre de l'iPhone (docs/PLANS-MAQUETTE.md §9.13) : configuration Expo en `automatic`, et
 * fonds de lancement égaux aux fonds du thème (recopiés dans app.config.ts, qui ne lit pas les paquets du dépôt).
 */
import { themes } from '@blowy/tokens';
import type { ExpoConfig } from 'expo/config';
import { describe, expect, it } from 'vitest';

import appConfig, { SPLASH_DARK, SPLASH_LIGHT } from '../app.config';

const config = appConfig({ config: {} } as Parameters<typeof appConfig>[0]) as ExpoConfig;

describe('thème de lancement', () => {
  it('suit le réglage de l’iPhone, fonds du thème', () => {
    expect(config.userInterfaceStyle).toBe('automatic');
    expect(SPLASH_LIGHT).toBe(themes.light.fond);
    expect(SPLASH_DARK).toBe(themes.dark.fond);
    expect(config.backgroundColor).toBe(themes.light.fond);
  });
});
