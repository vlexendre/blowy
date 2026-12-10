import type { Species } from '@blowy/domain';
import { LinearGradient } from 'expo-linear-gradient';
import { WarmWash } from '../atoms/WarmWash';
import { type ReactElement, type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, type RefreshControlProps, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarFadeOff } from '../lib/tab-bar-fade';
import { useTabBarSpace, useTabBarTop } from '../organisms/BottomTabBar';
import { alpha, color, radius, shadow, size, space, themed } from '../theme';

/** Ce que l'en-tête et le pied laissent voir de la carte (points depuis les bords de l'écran). */
export interface QuartierFrame {
  top: number;
  bottom: number;
}

export interface QuartierTemplateProps {
  /** La carte, en plein écran sous le reste ; en fonction, elle reçoit la partie visible. Ignorée en vue liste. */
  map: ReactNode | ((frame: QuartierFrame) => ReactNode);
  /** Pilule de gauche (la zone). */
  pills: ReactNode;
  /** Pilules de droite (l'autre moment, « Liste »). */
  pillsEnd?: ReactNode;
  /** Vue liste : remplace la carte par un défilement (les pilules restent en haut). */
  list?: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Bouton flottant à droite (« Poser un plan »), au-dessus de la carte flottante. */
  fab?: ReactNode;
  /** Carte flottante d'un plan : seule, à 12 pt au-dessus de la barre d'onglets. */
  card?: ReactNode;
  /** Panneau posé en bas, pleine largeur, jusque sous la barre (sans position, hors zone, vide, villes). */
  panel?: ReactNode;
  /** Salut au-dessus des pilules (« Bonjour, Alex » et sa ligne), sur le lavis chaud. */
  greeting?: ReactNode;
  /** Lavis chaud du haut (couleur du minimoa). */
  wash?: Species | null;
}

/**
 * Onglet Quartier (V7-Quartier) : la carte du quartier en plein écran, trois pilules en haut, le bouton « Poser un
 * plan » et la carte du plan choisi qui flotte seule au-dessus de la barre d'onglets. En vue liste : la même rangée de
 * pilules, la liste qui défile sous la barre (fondu de bord), le même bouton flottant.
 */
export function QuartierTemplate({ map, pills, pillsEnd, list, refreshControl, fab, card, panel, greeting, wash }: QuartierTemplateProps) {
  const insets = useSafeAreaInsets();
  const tabTop = useTabBarTop();
  const tabSpace = useTabBarSpace();
  const [head, setHead] = useState(insets.top + 64);
  const [foot, setFoot] = useState(0);
  const [panelH, setPanelH] = useState(0);
  const onHead = (e: LayoutChangeEvent) => setHead(Math.round(e.nativeEvent.layout.height));
  const onFoot = (e: LayoutChangeEvent) => setFoot(Math.round(e.nativeEvent.layout.height));
  const onPanel = (e: LayoutChangeEvent) => setPanelH(Math.round(e.nativeEvent.layout.height));
  // La carte d'un plan flotte juste au-dessus de la barre : jamais voilée par le fondu de bord.
  useTabBarFadeOff(!!card && !list && !panel);
  const cardGap = tabTop + size.aboveTabBar;
  const frame: QuartierFrame = { top: head + space.sm, bottom: panel ? panelH + space.md : cardGap + foot + space.md };

  return (
    <View style={styles.root}>
      {list ? (
        <ScrollView
          style={styles.fill}
          contentContainerStyle={{ paddingTop: head + space.sm, paddingBottom: cardGap + Math.max(foot, 50) + space.lg, paddingHorizontal: 16 }}
          refreshControl={refreshControl}
          showsVerticalScrollIndicator={false}
        >
          {list}
        </ScrollView>
      ) : typeof map === 'function' ? (
        map(frame)
      ) : (
        map
      )}
      <LinearGradient
        pointerEvents="box-none"
        // Avec le salut, le haut reste lisible sur la carte (fond plein qui s'efface sous les pilules).
        colors={list || greeting ? [color.night, alpha(color.night, 0.94), alpha(color.night, 0)] : [alpha(color.night, 0.6), alpha(color.night, 0)]}
        locations={list || greeting ? [0, 0.7, 1] : [0, 1]}
        style={[styles.head, { paddingTop: insets.top + space.sm }]}
        onLayout={onHead}
      >
        {wash ? <WarmWash species={wash} height={400} /> : null}
        {greeting ? <View style={styles.greeting}>{greeting}</View> : null}
        <View style={styles.pills} pointerEvents="box-none">
          {pills}
          <View style={styles.grow} />
          {pillsEnd}
        </View>
      </LinearGradient>
      {panel ? (
        <View style={[styles.panel, { paddingBottom: tabSpace + space.md }]} onLayout={onPanel}>
          <View style={styles.grabber} />
          {panel}
        </View>
      ) : (
        <View pointerEvents="box-none" style={[styles.foot, { bottom: cardGap }]} onLayout={onFoot}>
          {fab ? (
            <View style={styles.fab} pointerEvents="box-none">
              {fab}
            </View>
          ) : null}
          {card}
        </View>
      )}
    </View>
  );
}

const styles = themed(() => ({
  root: { flex: 1, backgroundColor: color.night, overflow: 'hidden' },
  fill: { flex: 1 },
  grow: { flex: 1 },
  head: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 14, paddingBottom: space.lg },
  pills: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  greeting: { paddingHorizontal: 4, paddingBottom: space.md },
  foot: { position: 'absolute', left: 16, right: 16, gap: space.md },
  fab: { flexDirection: 'row', justifyContent: 'flex-end' },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: color.panel,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: 16,
    paddingTop: 10,
    ...shadow.soft,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: color.line, marginBottom: space.md },
}));
