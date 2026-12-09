/**
 * Fondu de bord de la barre d'onglets : coupé tant qu'un écran pose une carte juste au-dessus de la barre (carte d'un
 * plan au Quartier), pour qu'elle ne soit jamais voilée. Compteur partagé (plusieurs écrans montés à la fois).
 */
import { useEffect, useSyncExternalStore } from 'react';

let holders = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Vrai quand aucun écran n'a coupé le fondu. */
export function useTabBarFade(): boolean {
  return useSyncExternalStore(subscribe, () => holders === 0, () => true);
}

/** Coupe le fondu tant que `active` (et que l'écran est monté). */
export function useTabBarFadeOff(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    holders += 1;
    emit();
    return () => {
      holders -= 1;
      emit();
    };
  }, [active]);
}
