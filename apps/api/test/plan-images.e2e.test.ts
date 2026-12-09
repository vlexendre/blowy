/**
 * Images des plans avec sharp (le vrai module) : ré-encodage sans métadonnées, vignette floue propre au plan.
 */
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { SharpImages } from '../src/integrations/images/sharp-images';

const photo = (): Promise<Buffer> =>
  sharp({ create: { width: 64, height: 48, channels: 3, background: { r: 200, g: 120, b: 80 } } })
    .withExif({ IFD0: { Make: 'Téléphone', Copyright: 'secret' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '48/1 51/1 0/1' } })
    .jpeg()
    .toBuffer();

describe('Images des plans (sharp)', () => {
  const images = new SharpImages();

  it('ré-encode une photo nette sans EXIF ni GPS', async () => {
    const input = await photo();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = (await images.reencode(input))!;
    const meta = await sharp(out).metadata();
    expect(meta.format).toBe('jpeg');
    expect(meta.exif).toBeUndefined();
    expect(out.includes(Buffer.from('secret'))).toBe(false);
  });

  it('vignette floue : sans métadonnées, mêmes octets pour une même place, différents d’une place à l’autre', async () => {
    const input = await photo();
    const a = (await images.planBlurred(input, 'cle-place-a'))!;
    const again = (await images.planBlurred(input, 'cle-place-a'))!;
    const b = (await images.planBlurred(input, 'cle-place-b'))!;
    expect(a.equals(again)).toBe(true);
    expect(a.equals(b)).toBe(false);
    expect((await sharp(a).metadata()).exif).toBeUndefined();
    expect((await sharp(a).metadata()).width).toBe(64);
  });
});
