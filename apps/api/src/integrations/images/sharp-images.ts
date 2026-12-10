import { createHash } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type SharpModule from 'sharp';
import { BLURRED_FINAL_SIGMA, BLURRED_SIDE, BLURRED_SOURCE_SIDE, type ImageProcessor, type ImagesStatus, withBlurRecipe } from './ports';

/** Au-delà, l'image est refusée sans être décodée (protection mémoire : une photo de téléphone en fait ~12 M). */
/** Côté maximal d'une photo nette servie. */
const REENCODE_SIDE = 1024;
const MAX_INPUT_PIXELS = 50_000_000;

type SharpFactory = typeof SharpModule;

/**
 * Vignette floue avec sharp (libvips), chargé à la première utilisation : les tests et le mode mémoire ne chargent
 * jamais le module natif.
 * 1. orientation EXIF appliquée, réduction à 12 × 12 px (recadrage au centre, comme le disque de l'app) ;
 * 2. flou gaussien à cette taille, puis agrandissement à 64 px et second flou (`BLURRED_FINAL_SIGMA`, flou effectif
 *    ≥ 0,36 × diamètre) : rien d'autre qu'un dégradé de couleurs, ni ovale de visage ni cheveux.
 * Un commentaire JPEG dit la version de la recette (`BLUR_RECIPE_TAG`).
 * Aucune métadonnée n'est recopiée (sharp n'en garde aucune par défaut).
 */
export class SharpImages implements ImageProcessor {
  private readonly logger = new Logger('SharpImages');
  private sharp: Promise<SharpFactory> | null = null;
  private state: ImagesStatus = 'unchecked';

  /**
   * Essai au démarrage (mode supabase) : une image de 16 × 16 px fabriquée en mémoire, puis sa vignette. Un module
   * natif absent ou cassé (binaire libvips manquant sur l'hébergeur) est journalisé en erreur et visible dans
   * `GET /health` ; l'API démarre quand même (visages cachés, le minimoa, tant que rien ne se fait).
   */
  async selfCheck(): Promise<ImagesStatus> {
    let detail = 'vignette vide';
    try {
      const sharp = await this.load();
      const sample = await sharp({ create: { width: 16, height: 16, channels: 3, background: { r: 120, g: 160, b: 200 } } }).jpeg().toBuffer();
      const out = await this.blurredThumbnail(sample);
      this.state = out && out.length > 0 ? 'ok' : 'failed';
    } catch (err) {
      detail = err instanceof Error ? err.message : 'erreur inconnue';
      this.state = 'failed';
    }
    if (this.state === 'ok') this.logger.log('sharp prêt (essai de vignette réussi)');
    else this.logger.error(`sharp ne marche pas, aucune vignette floue ne se fera : ${detail}`);
    return this.state;
  }

  status(): ImagesStatus {
    return this.state;
  }

  private load(): Promise<SharpFactory> {
    this.sharp ??= import('sharp').then((m) => ((m as { default?: SharpFactory }).default ?? (m as unknown as SharpFactory)));
    return this.sharp;
  }

  async blurredThumbnail(input: Buffer): Promise<Buffer | null> {
    try {
      const sharp = await this.load();
      const tiny = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' })
        .rotate()
        .resize(BLURRED_SOURCE_SIDE, BLURRED_SOURCE_SIDE, { fit: 'cover', position: 'centre' })
        .flatten({ background: '#808080' })
        .blur(1.2)
        .raw()
        .toBuffer({ resolveWithObject: true });
      return await sharp(tiny.data, { raw: { width: tiny.info.width, height: tiny.info.height, channels: tiny.info.channels } })
        .resize(BLURRED_SIDE, BLURRED_SIDE, { kernel: 'cubic' })
        .blur(BLURRED_FINAL_SIGMA)
        .jpeg({ quality: 70, mozjpeg: true })
        .toBuffer()
        .then(withBlurRecipe);
    } catch (err) {
      this.logger.warn(`vignette floue impossible : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
      return null;
    }
  }

  async planBlurred(input: Buffer, seed: string): Promise<Buffer | null> {
    try {
      const sharp = await this.load();
      const h = createHash('sha256').update(`plan-blur:${seed}`).digest();
      const meta = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' }).rotate().metadata();
      const w = meta.width ?? 0;
      const ht = meta.height ?? 0;
      if (w < 4 || ht < 4) return null;
      // Recadrage tiré de la clé : on retire jusqu'à 12 % de chaque côté.
      const cut = (b: number, side: number) => Math.floor((side * 0.12 * b) / 255);
      const left = cut(h[0] ?? 0, w);
      const top = cut(h[1] ?? 0, ht);
      const width = Math.max(2, w - left - cut(h[2] ?? 0, w));
      const height = Math.max(2, ht - top - cut(h[3] ?? 0, ht));
      const tiny = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' })
        .rotate()
        .extract({ left, top, width, height })
        .resize(BLURRED_SOURCE_SIDE, BLURRED_SOURCE_SIDE, { fit: 'cover', position: 'centre' })
        .flatten({ background: '#808080' })
        .blur(1.2)
        .raw()
        .toBuffer({ resolveWithObject: true });
      // Léger bruit déterministe (± 6 par canal), tiré de la clé.
      const noisy = Buffer.from(tiny.data);
      for (let i = 0; i < noisy.length; i++) {
        const n = ((h[i % h.length] ?? 0) ^ (i * 31)) % 13;
        noisy[i] = Math.max(0, Math.min(255, (noisy[i] ?? 0) + n - 6));
      }
      return await sharp(noisy, { raw: { width: tiny.info.width, height: tiny.info.height, channels: tiny.info.channels } })
        .resize(BLURRED_SIDE, BLURRED_SIDE, { kernel: 'cubic' })
        .blur(BLURRED_FINAL_SIGMA)
        .jpeg({ quality: 70, mozjpeg: true })
        .toBuffer()
        .then(withBlurRecipe);
    } catch (err) {
      this.logger.warn(`vignette floue de plan impossible : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
      return null;
    }
  }

  async reencode(input: Buffer): Promise<Buffer | null> {
    try {
      const sharp = await this.load();
      // Aucune métadonnée n'est recopiée (ni EXIF, ni GPS) : sharp n'en garde aucune sans `withMetadata`.
      return await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: 'error' })
        .rotate()
        .resize(REENCODE_SIDE, REENCODE_SIDE, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer();
    } catch (err) {
      this.logger.warn(`ré-encodage impossible : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
      return null;
    }
  }
}
