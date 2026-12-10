/**
 * Traitement d'image côté serveur. Une seule opération : la vignette très floue d'une photo de profil, seule image
 * envoyée aux personnes sans lien noué (docs/ADA-2027.md, décision 7). Elle doit être impossible à reconnaître :
 * la photo est d'abord réduite à quelques pixels (l'information perdue ne revient pas), puis floutée et agrandie.
 */
export interface ImageProcessor {
  /** Vignette floue (JPEG, carrée, `BLURRED_SIDE` px) ; null si l'image ne se lit pas (format inconnu, fichier abîmé). */
  blurredThumbnail(input: Buffer): Promise<Buffer | null>;
  /**
   * Vignette floue propre à un plan et à une place (`seed` : clé de la place) : même recette que `blurredThumbnail`,
   * avec un recadrage et un léger bruit tirés de `seed`, pour qu'une même personne ne se reconnaisse pas, image contre
   * image, d'un plan à l'autre. JPEG sans métadonnées ; null si l'image ne se lit pas.
   */
  planBlurred(input: Buffer, seed: string): Promise<Buffer | null>;
  /** Ré-encode une image servie (photo nette) : JPEG, orientation appliquée, aucune métadonnée (EXIF, GPS). */
  reencode(input: Buffer): Promise<Buffer | null>;
  /**
   * Essai au démarrage : une petite image fabriquée en mémoire passe par `blurredThumbnail`. Rend l'état, aussi lisible
   * ensuite par `status()` (`GET /health`).
   */
  selfCheck(): Promise<ImagesStatus>;
  /** `unchecked` tant que `selfCheck` n'a pas fini. */
  status(): ImagesStatus;
}

/** État du traitement d'image : `failed` = le module natif (sharp) ne marche pas, aucune vignette ne se fera. */
export type ImagesStatus = 'ok' | 'failed' | 'unchecked';

/** Côté de la vignette livrée (px). Petite : elle s'affiche dans des disques de 30 à 64 pt, déjà floue. */
export const BLURRED_SIDE = 64;
/** Côté de la copie réduite d'où naît la vignette : tout détail plus fin qu'un douzième du visage est perdu. */
export const BLURRED_SOURCE_SIDE = 12;
/**
 * Flou final, après l'agrandissement à `BLURRED_SIDE` (règle : flou effectif ≥ 0,36 × diamètre). Recette mesurée sur
 * un bord net (largeur 16 % → 84 % = 2σ) : 26 donne σ ≈ 0,37 × 64 px ; l'ancienne recette (6) ≈ 0,12, où l'on lisait
 * encore l'ovale du visage et les cheveux.
 */
export const BLURRED_FINAL_SIGMA = 26;
/** Flou effectif minimal d'une vignette, en part du diamètre (vérifié par les tests). */
export const BLURRED_MIN_RATIO = 0.36;
export const BLURRED_CONTENT_TYPE = 'image/jpeg';

/**
 * Version de la recette, écrite dans un commentaire JPEG (segment COM, aucune donnée sur la personne) : le minuteur
 * refait les vignettes stockées d'une recette plus ancienne (`AvatarBlurUpgradeJobs`).
 */
export const BLUR_RECIPE_TAG = 'minimoa-blur-v2';

/** Ajoute le commentaire de recette juste après le début du JPEG (SOI). Un autre format est rendu tel quel. */
export function withBlurRecipe(jpeg: Buffer): Buffer {
  if (jpeg.length < 2 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const tag = Buffer.from(BLUR_RECIPE_TAG, 'latin1');
  const comment = Buffer.concat([Buffer.from([0xff, 0xfe, 0, tag.length + 2]), tag]);
  return Buffer.concat([jpeg.subarray(0, 2), comment, jpeg.subarray(2)]);
}

/** La vignette est-elle de la recette actuelle ? */
export const hasBlurRecipe = (bytes: Buffer): boolean => bytes.subarray(0, 64).toString('latin1').includes(BLUR_RECIPE_TAG);
