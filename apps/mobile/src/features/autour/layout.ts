/**
 * W-Carte : les médaillons dans le cercle, sans chevauchement et sans cacher « Toi ». Le point de départ de chacun
 * est sa maille arrondie du serveur (`projectOnCircle`) ; on garde son angle autour du centre, on le pose sur un
 * anneau entre `MIN_R` (au-delà de « Toi » et de son étiquette) et `MAX_R` (dans le cercle), puis on écarte les angles
 * voisins d'au moins un diamètre de médaillon. Jamais une position exacte : seulement une direction arrondie.
 */
export const MEDAL = 70;
/** Écart minimal entre deux centres : un diamètre et un filet. */
export const MEDAL_GAP = MEDAL + 4;

export function layoutMedals<T extends { dx: number; dy: number }>(list: readonly T[], radiusPx: number): T[] {
  if (list.length === 0) return [];
  const minR = 96;
  const maxR = Math.max(minR, radiusPx - MEDAL / 2);
  // Écart d'angle qui garantit un diamètre entre deux médaillons, même au plus près du centre.
  const need = 2 * Math.asin(Math.min(1, MEDAL_GAP / 2 / minR));
  const items = list.map((p, i) => {
    const d = Math.hypot(p.dx, p.dy);
    // Pile au centre : une direction de repli, différente pour chacun.
    const a = d < 1 ? -Math.PI / 2 + i * need : Math.atan2(p.dy, p.dx);
    return { p, a, r: Math.max(minR, Math.min(maxR, d)) };
  });
  const order = [...items].sort((x, y) => x.a - y.a);
  const n = order.length;
  if (n * need <= 2 * Math.PI) {
    for (let pass = 0; pass < 200; pass++) {
      let moved = false;
      for (let i = 0; i < n; i++) {
        const cur = order[i];
        const next = order[(i + 1) % n];
        if (!cur || !next || n < 2) continue;
        const gap = i === n - 1 ? next.a + 2 * Math.PI - cur.a : next.a - cur.a;
        if (gap < need - 1e-6) {
          const push = (need - gap) / 2 + 1e-4;
          cur.a -= push;
          next.a += push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    // Repli sûr : si l'écartement n'a pas suffi, angles également répartis dans le même ordre, à partir du premier.
    const clash = order.some((cur, i) => {
      const next = order[(i + 1) % n];
      if (!next || n < 2) return false;
      const gap = i === n - 1 ? next.a + 2 * Math.PI - cur.a : next.a - cur.a;
      return gap < need - 1e-3;
    });
    if (clash) {
      const start = order[0]?.a ?? 0;
      order.forEach((o, i) => (o.a = start + (i * 2 * Math.PI) / n));
    }
  }
  // Sous « Toi », son étiquette : les médaillons d'en bas restent au bord du cercle (un rayon plus grand ne rapproche
  // jamais deux médaillons déjà écartés d'angle).
  return items.map(({ p, a, r }) => {
    const rr = Math.sin(a) > 0.4 ? maxR : r;
    return { ...p, dx: Math.round(Math.cos(a) * rr), dy: Math.round(Math.sin(a) * rr) };
  });
}
