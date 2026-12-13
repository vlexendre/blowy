import { createContext, type ReactNode, useContext } from 'react';

import { type Scheme, setScheme, theme as liveTheme, type ThemeTokens, themes } from '../theme';

const ThemeContext = createContext<ThemeTokens>(liveTheme);

export interface ThemeProviderProps {
  /** Mode imposé (galerie, tests) ; défaut : `dark`. Depuis « la nuit qui brille », les deux modes donnent la nuit. */
  scheme?: Scheme;
  children?: ReactNode;
}

/**
 * Thème de l'app : la nuit, seulement (« la nuit qui brille ») ; le réglage clair ou sombre de l'iPhone n'est plus
 * suivi. Règle le mode des objets vivants de `theme.ts` avant de rendre ses enfants, puis les remonte s'il change.
 */
export function ThemeProvider({ scheme = 'dark', children }: ThemeProviderProps) {
  setScheme(scheme);
  return (
    <ThemeContext.Provider value={themes[scheme]}>
      <SchemeKey key={scheme}>{children}</SchemeKey>
    </ThemeContext.Provider>
  );
}

function SchemeKey({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

/** Jetons sémantiques du thème (fond, carte, surface, encre, texte2, filet, accent, bouton…). */
export const useTheme = (): ThemeTokens => useContext(ThemeContext);
