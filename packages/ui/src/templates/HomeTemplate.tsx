import type { Species } from '@blowy/domain';
import type { ReactElement, ReactNode } from 'react';
import { type RefreshControlProps, StyleSheet, View } from 'react-native';
import Animated, { type useAnimatedScrollHandler } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScrollLockProvider, useScrollLock } from '../lib/scroll-lock';
import { useTabBarSpace } from '../organisms/BottomTabBar';
import { WarmWash } from '../atoms/WarmWash';
import { alpha, color, speciesColor, theme, themed } from '../theme';

/** Marges latérales de l'accueil (V7-Accueil `.defile` : 16). */
/** Marge latérale de l'accueil : la scène et les cartes prennent presque toute la largeur. */
const GUTTER = 10;

export interface HomeTemplateProps {
  /** Les blocs de l'accueil, dans l'ordre : la scène du minimoa, la séance du jour, puis « Ce soir ». */
  children: ReactNode;
  /** Lavis chaud du haut (couleur du minimoa). */
  wash?: Species | null;
  /** Petit écran (375 × 667) : marge haute 4 et 8 entre les blocs (sinon 16 et 12). */
  compact?: boolean;
  /** Tirer pour rafraîchir (`PetRefresh`). */
  refreshControl?: ReactElement<RefreshControlProps>;
  onScroll?: ReturnType<typeof useAnimatedScrollHandler>;
  scrollEventThrottle?: number;
}

/**
 * Gabarit de l'accueil (V7-Accueil) : trois blocs séparés sur le fond du mode, dans un seul défilement. En très grand
 * texte rien n'est coupé ; le dernier bloc s'arrête au-dessus de la barre d'onglets. Fournit le verrou de défilement
 * (`useScrollLock`) : attraper le minimoa ou glisser un soin bloque le défilement le temps du geste.
 */
export function HomeTemplate(props: HomeTemplateProps) {
  return (
    <ScrollLockProvider>
      <HomeScroll {...props} />
    </ScrollLockProvider>
  );
}

function HomeScroll({ children, compact = false, refreshControl, onScroll, scrollEventThrottle, wash }: HomeTemplateProps) {
  const { locked } = useScrollLock();
  const insets = useSafeAreaInsets();
  const barSpace = useTabBarSpace();
  return (
    <View style={styles.fill}>
      <Animated.ScrollView
        scrollEnabled={!locked}
        contentContainerStyle={{ paddingTop: insets.top + (compact ? 4 : 16), paddingBottom: barSpace + 12, paddingHorizontal: GUTTER, gap: compact ? 8 : 12 }}
        refreshControl={refreshControl}
        onScroll={onScroll}
        scrollEventThrottle={scrollEventThrottle}
        showsVerticalScrollIndicator={false}
      >
        {/* Lavis chaud : il défile avec le contenu (le salut et la scène sont posés dessus). */}
        {wash ? <WarmWash species={wash} height={insets.top + 360} /> : null}
        {children}
      </Animated.ScrollView>
      <View pointerEvents="none" style={[styles.status, { height: insets.top }]}>
        {wash ? <View style={[StyleSheet.absoluteFill, { backgroundColor: alpha(speciesColor[wash], theme.lavis) }]} /> : null}
      </View>
    </View>
  );
}

const styles = themed(() => ({
  fill: { flex: 1, backgroundColor: color.night },
  status: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: color.night },
}));
