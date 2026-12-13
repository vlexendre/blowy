/**
 * L'app est de nuit, seulement (« la nuit qui brille ») : configuration Expo en `dark`, et fonds de lancement égaux au
 * fond du thème (recopiés dans app.config.ts, qui ne lit pas les paquets du dépôt).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import { themes } from '@blowy/tokens';
import type { ExpoConfig } from 'expo/config';
import { describe, expect, it } from 'vitest';

import appConfig, { SPLASH_DARK, SPLASH_DOT_PT, SPLASH_LIGHT } from '../app.config';
import { CUES } from '../src/features/intro/partition';

const config = appConfig({ config: {} } as Parameters<typeof appConfig>[0]) as ExpoConfig;

describe('thème de lancement', () => {
  it('reste de nuit, fond du thème', () => {
    expect(config.userInterfaceStyle).toBe('dark');
    expect(SPLASH_LIGHT).toBe(themes.light.fond);
    expect(SPLASH_DARK).toBe(themes.dark.fond);
    expect(config.backgroundColor).toBe(themes.light.fond);
  });
});

/** Pixel (r, g, b, a) d'un PNG RGBA 8 bits sans filtre (celui qu'écrit `scripts/splash-dot.mts`). */
function pngPixel(file: string, x: number, y: number): number[] {
  const buf = fs.readFileSync(file);
  const width = buf.readUInt32BE(16);
  const chunks: Buffer[] = [];
  for (let at = 8; at < buf.length; ) {
    const len = buf.readUInt32BE(at);
    if (buf.toString('ascii', at + 4, at + 8) === 'IDAT') chunks.push(buf.subarray(at + 8, at + 8 + len));
    at += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(chunks));
  const o = y * (width * 4 + 1) + 1 + x * 4;
  return [raw[o]!, raw[o + 1]!, raw[o + 2]!, raw[o + 3]!];
}

describe('écran de lancement = première image du film d’ouverture', () => {
  it('fond de nuit, point jaune centré, de la taille du point du film', () => {
    const plugin = (config.plugins ?? []).find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen') as [string, Record<string, unknown>];
    expect(plugin[1].image).toBe('./assets/images/splash-dot.png');
    expect(plugin[1].imageWidth).toBe(SPLASH_DOT_PT);
    expect(plugin[1].backgroundColor).toBe(themes.dark.fond);
    const dot = CUES.find((c) => c.kind === 'glow' && c.glow === 'dot');
    expect(dot && dot.kind === 'glow' ? dot.size : null).toBe(SPLASH_DOT_PT);
    const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/images/splash-dot.png');
    const hex = themes.dark.bouton.replace('#', '');
    const yellow = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
    expect(pngPixel(file, 144, 144)).toEqual([...yellow, 255]);
    expect(pngPixel(file, 0, 0)[3]).toBe(0);
  });
});
