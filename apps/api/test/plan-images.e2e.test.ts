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

describe('Images en mémoire : vrais portraits fictifs, même traitement que la production', () => {
  it('démo locale : les personnes de démo ont un visage ; la route des visages sert une vraie vignette floue (sharp)', async () => {
    const { startWorld, onboardBody, upload } = await import('./helpers');
    const { MEMORY_DB } = await import('../src/shared/tokens');
    const { readFileSync } = await import('node:fs');
    const { randomUUID } = await import('node:crypto');
    const { createApiClient } = await import('@blowy/api-client');
    const w = await startWorld({ BLOWY_DEMO: '1', APP_IOS_PLANS_BUILD: '70' });
    try {
      const db = w.app.get<import('../src/persistence/memory-db').MemoryDb>(MEMORY_DB);
      const lea = db.profiles.get('00000000-0000-4000-8000-00000000000a');
      expect(lea?.avatarPath).toMatch(/^avatars\//);
      const id = randomUUID();
      const api = createApiClient({ baseUrl: w.baseUrl, getToken: () => `test:${id}`, getClientInfo: () => ({ platform: 'ios', build: 70 }) });
      await api.me.onboard(onboardBody({ displayName: 'Zoé', gender: 'femme', tastes: { envie: 'verre', table: 'ecoute', quartier: 'arrive', curiosite: 'tout_savoir', fin: 'on_verra' } }));
      // Ma propre photo : un vrai portrait envoyé par le ticket.
      const ticket = await api.me.avatarTicket('image/jpeg');
      await fetch(ticket.uploadUrl, { method: 'PUT', headers: { 'content-type': 'image/jpeg' }, body: readFileSync('fixtures/portraits/alex.jpg') });
      await api.me.setAvatar(ticket.path);
      const home = await api.plans.home();
      const face = home.plans.flatMap((c) => c.faces ?? []).find((f) => f.avatarUrl);
      expect(face?.face).toBe('blurred');
      const url = new URL(face!.avatarUrl!);
      const res = await fetch(`${w.baseUrl}${url.pathname}${url.search}`);
      expect(res.status).toBe(200);
      const bytes = Buffer.from(await res.arrayBuffer());
      const meta = await sharp(bytes).metadata();
      expect(meta).toMatchObject({ format: 'jpeg', width: 64, height: 64 });
      expect(meta.exif).toBeUndefined();
      expect(bytes.length).toBeGreaterThan(400);
    } finally {
      await w.close();
    }
  });
});
