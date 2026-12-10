/** Pose des étiquettes de plans sur la carte dessinée (pur, testé). */

/** Taille d'une étiquette (`PlanPin`), médaillon compris. */
export const PIN_W = 168;
/** Hauteur d'une étiquette : titre sur deux lignes + une ligne d'info (la grille n'en pose jamais deux l'une sur l'autre). */
export const PIN_H = 80;

/**
 * Pose les étiquettes une à une (déterministe) : chacune au plus près de son point, sans chevaucher les précédentes
 * ni sortir du cadre visible : chacune dans la case libre la plus proche d'une grille qui couvre le cadre.
 * Une étiquette qui ne trouve aucune place libre n'est pas posée (null) : la vue liste montre tous les plans.
 */
export function layoutPins(points: { x: number; y: number }[], box: { minX: number; maxX: number; minY: number; maxY: number }): ({ x: number; y: number } | null)[] {
  const placed: { x: number; y: number }[] = [];
  const free = (p: { x: number; y: number }) => placed.every((q) => Math.abs(q.x - p.x) >= PIN_W + 6 || Math.abs(q.y - p.y) >= PIN_H + 6);
  const grid: { x: number; y: number }[] = [];
  for (let y = box.minY; y <= box.maxY + 0.5; y += PIN_H + 6) for (let x = box.minX; x <= box.maxX + 0.5; x += (box.maxX - box.minX) / Math.max(1, Math.floor((box.maxX - box.minX) / (PIN_W + 6)))) grid.push({ x, y });
  return points.map((p) => {
    // La case libre la plus proche de la grille (colonnes fixes : rien ne se
    // perd entre deux colonnes).
    const candidates = [...grid];
    candidates.sort((a, b) => Math.hypot(a.x - p.x, (a.y - p.y) * 1.6) - Math.hypot(b.x - p.x, (b.y - p.y) * 1.6));
    const c = candidates.find(free) ?? null;
    if (c) placed.push(c);
    return c;
  });
}
