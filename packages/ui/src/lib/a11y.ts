import { type ComponentRef, useEffect, useRef } from 'react';
import { AccessibilityInfo, type View } from 'react-native';

/**
 * Place le focus de VoiceOver sur une vue (le titre d'un écran) quand `active` devient vrai. Le délai laisse finir
 * la transition d'écran, sans quoi iOS garde le focus où il était.
 */
export function useAccessibilityFocus(active = true, delay = 500) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => {
      // Le web (react-native-web) n'a pas cet appel : rien à faire.
      if (ref.current && typeof AccessibilityInfo.sendAccessibilityEvent === 'function') AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
    }, delay);
    return () => clearTimeout(timer);
  }, [active, delay]);
  return ref;
}

/** Fait lire une phrase par VoiceOver / TalkBack (bulle du minimoa, réaction) ; rien là où l'appel n'existe pas. */
export function announce(text: string): void {
  if (typeof AccessibilityInfo.announceForAccessibility === 'function') AccessibilityInfo.announceForAccessibility(text);
}
