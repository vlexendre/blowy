import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** VoiceOver (ou TalkBack) allumé : la carte « Autour de toi » ouvre alors sa vue en liste, l'alternative à la carte. */
export function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // Le web dit toujours « oui » (react-native-web) : la carte y reste la vue de départ.
    if (Platform.OS === 'web') return;
    let alive = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((v) => alive && setOn(v));
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return on;
}
