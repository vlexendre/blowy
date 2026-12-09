import { type ComponentRef, useEffect, useRef, useState } from 'react';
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

/** Un réglage d'accessibilité d'iOS lu au montage et suivi (faux là où il n'existe pas : web, Android). */
function useA11ySetting(read: (() => Promise<boolean>) | undefined, event: string): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (typeof read !== 'function') return;
    let alive = true;
    read()
      .then((v) => alive && setOn(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener(event as 'reduceTransparencyChanged', (v: boolean) => setOn(v));
    return () => {
      alive = false;
      sub?.remove();
    };
  }, [read, event]);
  return on;
}

const readTransparency = typeof AccessibilityInfo.isReduceTransparencyEnabled === 'function' ? () => AccessibilityInfo.isReduceTransparencyEnabled() : undefined;
const readContrast = typeof AccessibilityInfo.isDarkerSystemColorsEnabled === 'function' ? () => AccessibilityInfo.isDarkerSystemColorsEnabled() : undefined;

/** « Réduire la transparence » (iOS) : les matériaux de verre deviennent opaques. */
export function useReduceTransparency(): boolean {
  return useA11ySetting(readTransparency, 'reduceTransparencyChanged');
}

/** « Augmenter le contraste » (iOS, couleurs système plus sombres) : filets plus marqués. */
export function useIncreasedContrast(): boolean {
  return useA11ySetting(readContrast, 'darkerSystemColorsChanged');
}
