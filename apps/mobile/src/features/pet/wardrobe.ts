/**
 * Les quatre catégories de la garde-robe (W-GardeRobe : Tête, Yeux, Cou, Dos) et les emplacements de l'app : Tête =
 * `head` ; Yeux = `face` (lunettes, masques, et ce qui se pose sur le visage) ; Cou = `body` porté devant (écharpes,
 * colliers, nœuds, bretelles, salopette) ; Dos = `body` porté dans le dos (cape, ailes, sacs) et les objets tenus
 * (`toy` : ballon, doudou, skate…, portés à côté du corps). Aucun objet possédé ne reste sans case.
 */
export const WARDROBE_TABS = ['tete', 'yeux', 'cou', 'dos'] as const;
export type WardrobeTab = (typeof WARDROBE_TABS)[number];
const BACK_ITEMS: ReadonlySet<string> = new Set(['sac_a_dos', 'sac_main', 'cape', 'ailes', 'hiver_cape']);
export function wardrobeTab(item: { id: string; slot: string }): WardrobeTab {
  if (item.slot === 'head') return 'tete';
  if (item.slot === 'face') return 'yeux';
  if (item.slot === 'body') return BACK_ITEMS.has(item.id) ? 'dos' : 'cou';
  return 'dos';
}
