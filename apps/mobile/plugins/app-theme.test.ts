/**
 * L'app est de nuit, seulement (« la nuit qui brille ») : configuration Expo en `dark`, et fonds de lancement égaux au
 * fond du thème (recopiés dans app.config.ts, qui ne lit pas les paquets du dépôt).
 */
import { themes } from '@blowy/tokens';
import type { ExpoConfig } from 'expo/config';
import { describe, expect, it } from 'vitest';

import appConfig, { SPLASH_DARK, SPLASH_LIGHT } from '../app.config';

const config = appConfig({ config: {} } as Parameters<typeof appConfig>[0]) as ExpoConfig;

describe('thème de lancement', () => {
  it('reste de nuit, fond du thème', () => {
    expect(config.userInterfaceStyle).toBe('dark');
    expect(SPLASH_LIGHT).toBe(themes.light.fond);
    expect(SPLASH_DARK).toBe(themes.dark.fond);
    expect(config.backgroundColor).toBe(themes.light.fond);
  });
});
