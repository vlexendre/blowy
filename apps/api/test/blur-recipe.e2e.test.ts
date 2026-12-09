/**
 * Vignettes floues (règle : flou effectif ≥ 0,36 × diamètre), mesurées sur de vraies images avec sharp : un bord net
 * noir / blanc donne la largeur de transition (16 % → 84 % = 2σ) ; un portrait fictif ne garde presque aucune énergie
 * haute fréquence. Puis le minuteur refait les vignettes stockées d'une ancienne recette, une seule fois.
 */
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BLURRED_MIN_RATIO, BLURRED_SIDE, hasBlurRecipe } from '../src/integrations/images/ports';
import { SharpImages } from '../src/integrations/images/sharp-images';
import type { MemoryStorage } from '../src/integrations/storage/memory-storage';
import { AvatarBlurUpgradeJobs } from '../src/modules/me/application/avatar-blur-upgrade.jobs';
import { blurPathOf } from '../src/modules/me/application/avatar-blurs';
import type { MemoryDb } from '../src/persistence/memory-db';
import { MEMORY_DB, STORAGE } from '../src/shared/tokens';
import { type TestWorld, onboardBody, startWorld, upload } from './helpers';

const images = new SharpImages();

async function edgeRatio(out: Buffer): Promise<number> {
  const { data, info } = await sharp(out).greyscale().raw().toBuffer({ resolveWithObject: true });
  const y = Math.floor(info.height / 2);
  const row = [...data.subarray(y * info.width, (y + 1) * info.width)];
  const above = (p: number) => {
    const i = row.findIndex((v) => v >= 255 * p);
    return i < 0 ? row.length : i;
  };
  const below = (p: number) => {
    let i = row.length - 1;
    while (i >= 0 && (row[i] ?? 0) > 255 * p) i--;
    return i + 1;
  };
  return (above(0.84) - below(0.16)) / 2 / info.width;
}

/**
 * Énergie de structure : moyenne des carrés des écarts entre pixels à 4 px de distance (au-dessus du bruit du JPEG).
 * Mesurée sur les portraits fictifs : ancienne recette 28 à 54 ; recette actuelle 1,6 à 9.
 */
async function structure(out: Buffer): Promise<number> {
  const { data, info } = await sharp(out).greyscale().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const d = 4;
  let s = 0;
  let n = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < w; x++) {
      const v = data[y * w + x]!;
      if (x + d < w) {
        s += (v - data[y * w + x + d]!) ** 2;
        n++;
      }
      if (y + d < info.height) {
        s += (v - data[(y + d) * w + x]!) ** 2;
        n++;
      }
    }
  return s / n;
}

describe('vignettes floues : la recette', () => {
  const step = () => sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="200" height="400"/><rect x="200" width="200" height="400" fill="#fff"/></svg>')).png().toBuffer();

  it('flou effectif ≥ 0,36 × diamètre, vignette commune et vignette propre au plan ; version de recette écrite', async () => {
    const thumb = (await images.blurredThumbnail(await step()))!;
    const { width } = await sharp(thumb).metadata();
    expect(width).toBe(BLURRED_SIDE);
    expect(await edgeRatio(thumb)).toBeGreaterThanOrEqual(BLURRED_MIN_RATIO);
    expect(hasBlurRecipe(thumb)).toBe(true);
    const plan = (await images.planBlurred(await step(), 'cle-de-place-test'))!;
    expect(await edgeRatio(plan)).toBeGreaterThanOrEqual(BLURRED_MIN_RATIO - 0.02);
    expect(hasBlurRecipe(plan)).toBe(true);
  });

  it('portraits fictifs : presque plus d’énergie haute fréquence (ni ovale ni cheveux lisibles)', async () => {
    for (const name of ['alex', 'hugo', 'jules', 'yanis']) {
      const photo = readFileSync(new URL(`../fixtures/portraits/${name}.jpg`, import.meta.url));
      const out = (await images.blurredThumbnail(photo))!;
      expect(await structure(out), name).toBeLessThan(15);
      expect(await structure((await images.planBlurred(photo, `place-${name}`))!), name).toBeLessThan(15);
    }
  });
});

describe('vignettes floues : refaites par le minuteur (AvatarBlurUpgradeJobs)', () => {
  let w: TestWorld;
  beforeAll(async () => {
    w = await startWorld();
  });
  afterAll(() => w.close());

  it('une vignette d’ancienne recette est refaite une fois ; une vignette actuelle n’est pas touchée', async () => {
    const id = randomUUID();
    const c = w.client(id);
    await c.api.me.onboard(onboardBody({ displayName: 'Lou' }));
    const ticket = await c.api.me.avatarTicket('image/jpeg');
    await upload(ticket.uploadUrl);
    await c.api.me.setAvatar(ticket.path);
    const db = w.app.get<MemoryDb>(MEMORY_DB);
    const path = db.profiles.get(id)!.avatarPath!;
    const storage = w.app.get<MemoryStorage>(STORAGE);
    const target = blurPathOf(path);
    expect(hasBlurRecipe((await storage.read(target))!.bytes)).toBe(true);
    // Ancienne recette : sans le commentaire de version.
    await storage.write(target, { bytes: Buffer.from([0xff, 0xd8, 0xff, 0xd9]), contentType: 'image/jpeg' });
    const jobs = w.app.get(AvatarBlurUpgradeJobs);
    expect(await jobs.runDue(w.clock.now())).toBe(1);
    expect(hasBlurRecipe((await storage.read(target))!.bytes)).toBe(true);
    // Rejoué (nouvelle passe) : rien à refaire.
    w.clock.advanceDays(2);
    expect(await jobs.runDue(w.clock.now())).toBe(0);
  });
});
