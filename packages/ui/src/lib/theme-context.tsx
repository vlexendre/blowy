import { createContext, type ReactNode, useContext } from 'react';
import { useColorScheme } from 'react-native';

import { type Scheme, setScheme, theme as liveTheme, type ThemeTokens, themes } from '../theme';

const ThemeContext = createContext<ThemeTokens>(liveTheme);

export interface ThemeProviderProps {
  /** Mode imposé (galerie, tests) ; défaut : celui de l'iPhone (`useColorScheme`). */
  scheme?: Scheme;
  children?: ReactNode;
}

/**
 * Mode clair ou sombre, qui suit le réglage de l'iPhone (§9.13). Règle le mode des objets vivants de `theme.ts`
 * avant de rendre ses enfants, puis les remonte quand il change : chaque composant relit ses couleurs (même ceux
 * mémoïsés), la navigation garde son état.
 */
export function ThemeProvider({ scheme, children }: ThemeProviderProps) {
  const system = useColorScheme();
  const mode: Scheme = scheme ?? (system === 'dark' ? 'dark' : 'light');
  setScheme(mode);
  return (
    <ThemeContext.Provider value={themes[mode]}>
      <SchemeKey key={mode}>{children}</SchemeKey>
    </ThemeContext.Provider>
  );
}

function SchemeKey({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

/** Jetons sémantiques du mode courant (fond, carte, surface, encre, texte2, filet, accent, bouton…). */
export const useTheme = (): ThemeTokens => useContext(ThemeContext);
