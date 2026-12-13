/**
 * Image de l'écran de lancement : le point jaune du film d'ouverture (première image du film), sur fond transparent ;
 * le fond de nuit vient de la configuration (`app.config.ts`, `expo-splash-screen`). Écrit `assets/images/splash-dot.png`.
 * Relancer si la couleur ou la taille change : `pnpm --filter @blowy/mobile exec tsx scripts/splash-dot.mts`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

import { themes } from '@blowy/tokens';

/** Côté de l'image en pixels (affichée à `SPLASH_DOT_PT` points : nette jusqu'au @3x et au-delà). */
const SIZE = 288;
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/images/splash-dot.png');

const hex = themes.dark.bouton.replace('#', '');
const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

// Disque plein, bord lissé (couverture du pixel estimée par sur-échantillonnage 4 × 4).
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
const c = SIZE / 2;
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0;
  for (let x = 0; x < SIZE; x++) {
    let cover = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const dx = x + (sx + 0.5) / 4 - c;
      const dy = y + (sy + 0.5) / 4 - c;
      if (dx * dx + dy * dy <= c * c) cover++;
    }
    const o = y * (SIZE * 4 + 1) + 1 + x * 4;
    raw[o] = r;
    raw[o + 1] = g;
    raw[o + 2] = b;
    raw[o + 3] = Math.round((cover / 16) * 255);
  }
}

const chunk = (type: string, data: Buffer): Buffer => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
};
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header[8] = 8; // 8 bits par canal
header[9] = 6; // RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', header),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(out, png);
console.log(`${path.relative(process.cwd(), out)} : ${SIZE} × ${SIZE}, #${hex}`);
