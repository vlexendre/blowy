import { createHash } from 'node:crypto';
import { type ImageProcessor, type ImagesStatus, withBlurRecipe } from './ports';
import { SharpImages } from './sharp-images';

/** Une vraie image (JPEG, PNG, WebP), assez grande pour être une photo : pas les octets factices des tests. */
const REAL_IMAGE_MIN_BYTES = 1024;
const isRealImage = (b: Buffer): boolean =>
  b.length >= REAL_IMAGE_MIN_BYTES &&
  ((b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50) || b.subarray(8, 12).toString('latin1') === 'WEBP');

/** JPEG gris de 1 × 1 px : une vraie image, que l'app affiche en local, et qui ne doit rien à la photo d'origine. */
const GREY_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==',
  'base64',
);

/** Un commentaire JPEG (FFFE) ne change pas l'image : l'empreinte y tient sans la rendre illisible. */
function tagged(text: string): Buffer {
  const tag = Buffer.from(text);
  const comment = Buffer.concat([Buffer.from([0xff, 0xfe, 0, tag.length + 2]), tag]);
  return Buffer.concat([GREY_JPEG.subarray(0, 2), comment, GREY_JPEG.subarray(2)]);
}

/**
 * Adaptateur mémoire (tests, développement local). Une vraie photo (portraits fictifs de `fixtures/portraits`, photo
 * prise dans l'app en local) passe par le même traitement que la production (sharp : vignette floue, vignette propre au
 * plan, ré-encodage sans métadonnées), pour que l'app montre de vrais visages en local. Les octets factices des tests
 * rendent la petite image grise suivie d'une empreinte de l'entrée (pour distinguer deux vignettes), sans jamais
 * recopier un octet. Un fichier vide ne se lit pas.
 */
export class MemoryImages implements ImageProcessor {
  private readonly real = new SharpImages();
  /** Nombre de vignettes fabriquées (tests). */
  made = 0;
  private state: ImagesStatus = 'unchecked';

  async selfCheck(): Promise<ImagesStatus> {
    this.state = 'ok';
    return this.state;
  }

  status(): ImagesStatus {
    return this.state;
  }

  async blurredThumbnail(input: Buffer): Promise<Buffer | null> {
    if (input.length === 0) return null;
    this.made += 1;
    if (isRealImage(input)) {
      const out = await this.real.blurredThumbnail(input);
      if (out) return out;
    }
    return withBlurRecipe(tagged(`blur:${createHash('sha256').update(input).digest('hex').slice(0, 12)}`));
  }

  async planBlurred(input: Buffer, seed: string): Promise<Buffer | null> {
    if (input.length === 0) return null;
    if (isRealImage(input)) {
      const out = await this.real.planBlurred(input, seed);
      if (out) return out;
    }
    return withBlurRecipe(tagged(`plan-blur:${createHash('sha256').update(input).update(seed).digest('hex').slice(0, 12)}`));
  }

  async reencode(input: Buffer): Promise<Buffer | null> {
    if (input.length === 0) return null;
    if (isRealImage(input)) {
      const out = await this.real.reencode(input);
      if (out) return out;
    }
    return tagged(`clear:${createHash('sha256').update(input).digest('hex').slice(0, 12)}`);
  }
}
