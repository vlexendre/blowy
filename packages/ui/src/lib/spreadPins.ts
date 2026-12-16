/**
 * Carte des rencontres : cadre la carte sur les gens présents (comme TripBFF) et écarte les pastilles qui se
 * chevaucheraient, pour qu'aucun visage n'en cache un autre ni le tien au centre. Les positions reçues sont déjà
 * arrondies et décalées par le serveur ; l'écart ajouté ne les rend pas plus précises.
 */
export interface LatLng {
  latitude: number;
  longitude: number;
}

/** Demi-côté du cadre (km) : tout le monde visible avec de l'air, entre 1,2 km et le cercle entier. */
export function frameFor(center: LatLng, points: readonly LatLng[], radiusKm: number): number {
  const cos = Math.cos((center.latitude * Math.PI) / 180);
  let far = 0;
  for (const p of points) {
    far = Math.max(far, Math.abs((p.longitude - center.longitude) * 111 * cos), Math.abs((p.latitude - center.latitude) * 111));
  }
  return Math.min(radiusKm * 1.15, Math.max(1.2, far * 1.3));
}

/**
 * Écarte les points pour qu'ils soient à `gapPt` points l'un de l'autre au moins, et à `mePt` du centre, à l'échelle
 * `ptPerKm`. Quelques passes de répulsion ; l'ordre et le nombre de points ne changent pas.
 */
export function spreadPins<T extends { at: LatLng }>(center: LatLng, pins: readonly T[], ptPerKm: number, gapPt: number, mePt: number): T[] {
  const cos = Math.max(0.2, Math.cos((center.latitude * Math.PI) / 180));
  const xy = pins.map((p, i) => {
    let x = (p.at.longitude - center.longitude) * 111 * cos * ptPerKm;
    let y = -(p.at.latitude - center.latitude) * 111 * ptPerKm;
    // Deux points confondus : un petit décalage stable pour savoir dans quel sens les écarter.
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) {
      x = Math.cos(i * 2.4) * 4;
      y = Math.sin(i * 2.4) * 4;
    }
    return { x, y };
  });
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 0; i < xy.length; i++) {
      const a = xy[i]!;
      const dc = Math.hypot(a.x, a.y);
      if (dc < mePt) {
        const k = (mePt - dc) / Math.max(dc, 0.01);
        a.x += a.x * k;
        a.y += a.y * k;
        moved = true;
      }
      for (let j = i + 1; j < xy.length; j++) {
        const b = xy[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < gapPt) {
          const push = (gapPt - d) / 2 / Math.max(d, 0.01);
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return pins.map((p, i) => ({
    ...p,
    at: { latitude: center.latitude - xy[i]!.y / ptPerKm / 111, longitude: center.longitude + xy[i]!.x / ptPerKm / 111 / cos },
  }));
}
