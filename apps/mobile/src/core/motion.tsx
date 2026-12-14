import { MotionFocus, SheetTemplate, useSheet } from '@blowy/ui';
import { useIsFocused } from 'expo-router';
import type { ReactNode } from 'react';

/**
 * Enveloppe d'un écran : ses boucles d'animation (respiration du pet, reflets, « … ») s'arrêtent quand l'écran
 * n'est plus au premier plan (onglet quitté, écran recouvert). L'arrière-plan de l'app est géré par `MotionHost`.
 */
export function ScreenMotion({ children }: { children?: ReactNode }) {
  const focused = useIsFocused();
  return <MotionFocus active={focused}>{children}</MotionFocus>;
}

/**
 * Un écran présenté en tiroir du bas (route `SHEET` de `app/_layout.tsx`) : il monte du bas par-dessus l'écran d'où on
 * vient, se tire vers le bas par sa poignée et redescend avant `onClose` (jamais un fondu). `children` peut être une
 * fonction qui reçoit `close` : un bouton de l'écran (« Pas cette fois ») fait alors redescendre le tiroir lui aussi.
 */
export function SheetScreen({ onClose, closeLabel, children }: { onClose: () => void; closeLabel: string; children?: ReactNode | ((close: () => void) => ReactNode) }) {
  return (
    <ScreenMotion>
      <SheetTemplate asScreen bare visible onClose={onClose} closeLabel={closeLabel}>
        <SheetBody onClose={onClose}>{children}</SheetBody>
      </SheetTemplate>
    </ScreenMotion>
  );
}

function SheetBody({ onClose, children }: { onClose: () => void; children?: ReactNode | ((close: () => void) => ReactNode) }) {
  const sheet = useSheet();
  const close = sheet ? sheet.close : onClose;
  return <>{typeof children === 'function' ? children(close) : children}</>;
}
