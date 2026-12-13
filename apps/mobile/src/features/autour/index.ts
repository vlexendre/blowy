/** « Autour de toi » (ouverte depuis Rencontres) : la carte de ta zone et les présentations du jour réunies. */
export { NeighborFiche } from './Fiche';
export { canWave, type Neighbor, type QuartierPeople, quartierPeople } from './people';
export { QuartierList, type QuartierListProps } from './QuartierList';
export { useQuartierMap } from './useQuartierMap';
export { layoutMedals } from './layout';

/**
 * Place d'un point du serveur (déjà arrondi en mailles de ~2 km) sur le cercle dessiné de W-Carte : décalage en
 * points depuis le centre, à l'échelle `rayonPx` pour `rayonKm`. Dedans (`inside`) : gardé à l'intérieur du cercle
 * moins la moitié d'un médaillon ; dehors : poussé au-delà du cercle et gardé à l'écran.
 */
export function projectOnCircle(
  center: { latitude: number; longitude: number },
  point: { latitude: number; longitude: number },
  radiusKm: number,
  radiusPx: number,
  inside: boolean,
  bounds: { halfWidth: number; up: number; down: number },
): { dx: number; dy: number } {
  const kx = 111.32 * Math.cos((center.latitude * Math.PI) / 180);
  let dx = ((point.longitude - center.longitude) * kx * radiusPx) / radiusKm;
  let dy = (-(point.latitude - center.latitude) * 110.57 * radiusPx) / radiusKm;
  const d = Math.hypot(dx, dy);
  if (inside) {
    const max = radiusPx - 40;
    // Au centre, c'est toi : un médaillon trop près est poussé à mi-chemin du bord.
    const min = 70;
    const r = d === 0 ? min : Math.max(min, Math.min(max, d));
    const a = d === 0 ? -Math.PI / 4 : Math.atan2(dy, dx);
    dx = Math.cos(a) * r;
    dy = Math.sin(a) * r;
  } else {
    const r = Math.max(radiusPx + 30, d);
    const a = Math.atan2(dy, dx);
    dx = Math.max(-bounds.halfWidth + 24, Math.min(bounds.halfWidth - 24, Math.cos(a) * r));
    dy = Math.max(-bounds.up, Math.min(bounds.down, Math.sin(a) * r));
  }
  return { dx: Math.round(dx), dy: Math.round(dy) };
}
