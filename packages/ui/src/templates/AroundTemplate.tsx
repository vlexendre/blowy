import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { useCanvasTop } from '../lib/canvas';
import { BackDisc, CtaButton, NightCard, speciesRing, TiltTag } from '../molecules/NightKit';
import { AroundMap, type GeoPoint, HAS_REAL_MAP } from '../organisms/AroundMap';
import { Canvas } from './Canvas';

/** Rayon du cercle des 10 km (W-Carte), en points ; centre à 390 du haut. */
export const AROUND_RADIUS = 150;
const CENTER_Y = 390;

export interface AroundPerson {
  key: string;
  /** Décalage depuis le centre du cercle, en points (déjà projeté et borné par l'app). */
  dx: number;
  dy: number;
  /** Espèce du minimoa (silhouette neutre si inconnue). */
  species: Species | null;
  outfit?: Outfit | null;
  accessibilityLabel: string;
  onPress?: () => void;
  /** Position arrondie et décalée par le serveur : sa place sur la carte réelle (iPhone). */
  at?: GeoPoint;
  /** Minimoa flou et anonyme (sans Minimoa+, personne que tu ne connais pas) : l'espèce seulement, sous un voile. */
  blurred?: boolean;
}

export interface AroundTemplateProps {
  title: string;
  /** Pastille de zone, à droite du titre. */
  zone: { label: string; onPress: () => void; accessibilityHint?: string };
  /** Étiquette jaune penchée sur le cercle (« 10 KM »). */
  radiusLabel: string;
  me: { species: Species; outfit?: Outfit | null; label: string; accessibilityLabel: string };
  people: readonly AroundPerson[];
  /** Silhouettes floues au-delà du cercle (décalages depuis le centre). */
  far: readonly { dx: number; dy: number }[];
  /** Étiquette rose penchée (« 12 PLUS LOIN »), seulement s'il y en a. */
  farLabel?: string | null;
  /** Bandeau du bas (« 3 minimoas compatibles ici », Minimoa+), ou une ligne sans position. */
  strip?: { title: string; text: string; ctaLabel?: string; onCta?: () => void } | null;
  /** Sous le titre (bannières d'erreur ou de mode discret). */
  notice?: ReactNode;
  /** Écran poussé (`/carte`) : le disque retour, le titre décalé à droite. */
  back?: { onPress: () => void; label: string } | null;
  /** Bas de l'écran, à la place de la poignée (fiche d'une personne touchée). */
  bottom?: ReactNode;
  /**
   * Zone réelle (centre arrondi, rayon) : sur iPhone, une vraie carte (Plans) remplace le plan dessiné ; `farAt` : les
   * silhouettes floues à leur position. Sans `geo` (ou sur le web) : le plan dessiné.
   */
  geo?: { center: GeoPoint; radiusKm: number } | null;
  /** Minimoa+ : la vraie carte se déplace et se zoome ; sans, figée sur ta zone (personne au-delà). */
  mapInteractive?: boolean;
  /** Tous les minimoas de la zone pour la vraie carte (compatibles ou non, flous sans Minimoa+) ; défaut : `people`. */
  mapPeople?: readonly AroundPerson[];
  /** Poignée d'une feuille fermée par défaut (« Aujourd’hui · 3 personnes ») : la toucher ou la tirer l'ouvre. */
  pull?: { title: string; text?: string; onOpen: () => void; accessibilityLabel: string } | null;
}

const STREETS: readonly [number, number, number, number, number][] = [
  [-20, 250, 410, 180, 16],
  [-20, 470, 410, 560, 16],
  [90, -10, 150, 860, 12],
  [300, -10, 250, 860, 12],
  [-20, 360, 410, 330, 6],
  [200, 120, 360, 700, 6],
  [20, 640, 400, 700, 6],
];

function Medal({ p, i }: { p: AroundPerson; i: number }) {
  const tilt = [-8, 7, -5, 6, -4, 8][i % 6] ?? 0;
  const body = (
    <View style={{ width: 70, height: 70, borderRadius: 35, borderWidth: 4, borderColor: kit.blanc, backgroundColor: kit.fond, overflow: 'hidden', alignItems: 'center', shadowColor: kit.ombreMedaillon, shadowOpacity: 1, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } }}>
      {p.species ? (
        <View style={{ marginTop: 10 }}>
          <Figure species={p.species} outfit={p.outfit} w={66} h={80} flat />
        </View>
      ) : (
        <View style={{ marginTop: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: kit.plan.silhouette, opacity: 0.8 }} />
      )}
      {/* Flou : un voile givré sur le minimoa (ni visage, ni nom, ni position fine). */}
      {p.blurred ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: kit.plan.silhouette, opacity: 0.62 }} /> : null}
    </View>
  );
  return (
    <View style={{ transform: [{ rotate: `${tilt}deg` }] }}>
      {p.onPress ? (
        <Pressable onPress={p.onPress} accessibilityLabel={p.accessibilityLabel} hitSlop={6}>
          {body}
        </Pressable>
      ) : (
        <View accessible accessibilityRole="image" accessibilityLabel={p.accessibilityLabel}>
          {body}
        </View>
      )}
    </View>
  );
}

/**
 * Autour de toi (W-Carte), l'onglet Rencontres : un plan dessiné (rues, eau, parc), le cercle pointillé de tes 10 km
 * et son étiquette penchée, les minimoas compatibles en médaillons dans le cercle (espèce seulement, jamais une
 * position exacte : mailles de ~2 km du serveur), toi au centre, les silhouettes floues au-delà et « 12 PLUS LOIN »,
 * puis le bandeau « 3 minimoas compatibles ici » et Minimoa+ au-dessus des onglets.
 */
export function AroundTemplate({ title, zone, radiusLabel, me, people, far, farLabel, strip, notice, back, bottom, pull, geo, mapInteractive = false, mapPeople }: AroundTemplateProps) {
  const { width, height } = useWindowDimensions();
  const cx = width / 2;
  const cy = useCanvasTop(CENTER_Y);
  const sx = width / 390;
  // Vraie carte (iPhone, zone connue) : Plans remplace le plan dessiné ; les médaillons y sont posés à leur position.
  const real = HAS_REAL_MAP && !!geo;
  const meNode = (
        <View style={{ width: 78, height: 100 }} accessible accessibilityRole="image" accessibilityLabel={me.accessibilityLabel}>
          <View style={{ width: 78, height: 78, borderRadius: 39, borderWidth: 4, borderColor: speciesRing[me.species], backgroundColor: kit.fond, overflow: 'hidden', alignItems: 'center' }}>
            <View style={{ marginTop: 10 }}>
              <Figure species={me.species} outfit={me.outfit} w={74} h={88} flat />
            </View>
          </View>
          <View style={{ position: 'absolute', top: 72, left: 0, right: 0, alignItems: 'center' }}>
            <View style={{ backgroundColor: kit.blanc, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10 }}>
              <Typo size={13} weight={700} color={kit.encreJaune}>
                {me.label}
              </Typo>
            </View>
          </View>
        </View>
  );
  return (
    <Canvas background={kit.plan.fond}>
      {real && geo ? (
        <AroundMap
          center={geo.center}
          radiusKm={geo.radiusKm}
          me={meNode}
          people={(mapPeople ?? people).filter((p) => p.at).map((p, i) => ({ key: p.key, at: p.at!, node: <Medal p={p} i={i} /> }))}
          interactive={mapInteractive}
          padding={{ top: 120, bottom: strip ? 210 : 120 }}
          ring={kit.jaune}
          ringFill={kit.plan.cercle}
        />
      ) : null}
      {real ? null : (
      <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
        <Path d={`M${-10 * sx} 720 C ${80 * sx} 660, ${150 * sx} 760, ${400 * sx} 690 L ${400 * sx} ${height + 20} L ${-10 * sx} ${height + 20} Z`} fill={kit.plan.eau} />
        <Rect x={170 * sx} y={cy - 180} width={70} height={90} rx={18} fill={kit.plan.parc} />
        {STREETS.map(([x1, y1, x2, y2, w], i) => (
          <Line key={i} x1={x1 * sx} y1={y1 + (cy - CENTER_Y)} x2={x2 * sx} y2={y2 + (cy - CENTER_Y)} stroke={kit.plan.rue} strokeWidth={w} strokeLinecap="round" />
        ))}
        <Circle cx={cx} cy={cy} r={AROUND_RADIUS} fill={kit.plan.cercle} stroke={kit.jaune} strokeWidth={2} strokeDasharray="4 8" />
        {far.map((f, i) => (
          <Circle key={i} cx={cx + f.dx} cy={cy + f.dy} r={20} fill={kit.plan.silhouette} opacity={0.55} />
        ))}
      </Svg>
      )}
      {back ? <BackDisc onPress={back.onPress} accessibilityLabel={back.label} /> : null}
      <At top={58} left={back ? 72 : 16} right={16} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexShrink: 1, maxWidth: back ? 150 : 170 }}>
          <Typo size={34} weight="display" upper accessibilityRole="header">
            {title}
          </Typo>
        </View>
        <Pressable
          onPress={zone.onPress}
          accessibilityLabel={zone.label}
          accessibilityHint={zone.accessibilityHint}
          style={{ height: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: kit.filetChamp, backgroundColor: kit.pastilleCarte, justifyContent: 'center' }}
        >
          <Typo size={14} weight={600}>
            {zone.label}
          </Typo>
        </Pressable>
      </At>
      {notice ? (
        <At top={140} left={16} right={16} gap={8}>
          {notice}
        </At>
      ) : null}
      {real ? null : (
        <View pointerEvents="none" style={{ position: 'absolute', left: cx - 63, top: cy - 164 }}>
          <TiltTag label={radiusLabel} tone="yellow" rotate={-4} size={13} display={false} />
        </View>
      )}
      {farLabel && !real ? (
        <View pointerEvents="none" style={{ position: 'absolute', right: 14, top: cy - 194 }}>
          <TiltTag label={farLabel} tone="pink" rotate={5} size={15} />
        </View>
      ) : null}
      {real
        ? null
        : people.map((p, i) => (
            <View key={p.key} style={{ position: 'absolute', left: cx + p.dx - 35, top: cy + p.dy - 35 }}>
              <Medal p={p} i={i} />
            </View>
          ))}
      {real ? null : (
        <View style={{ position: 'absolute', left: cx - 39, top: cy - 38 }}>{meNode}</View>
      )}
      {strip ? (
        <At bottom={102} left={16} right={16}>
          <NightCard glass padding={14} paddingLeft={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Verre name="cadenas" size={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <Typo size={16} weight="display" leading={1.15}>
                {strip.title}
              </Typo>
              <Typo size={13} color={kit.texte2}>
                {strip.text}
              </Typo>
            </View>
            {strip.ctaLabel && strip.onCta ? <CtaButton label={strip.ctaLabel} onPress={strip.onCta} tone="white" height={48} size={15} style={{ paddingHorizontal: 16 }} /> : null}
          </NightCard>
        </At>
      ) : null}
      {bottom ? (
        <At bottom={34} left={16} right={16}>
          {bottom}
        </At>
      ) : pull ? (
        <At bottom={34} left={16} right={16}>
          <Pressable onPress={pull.onOpen} accessibilityRole="button" accessibilityLabel={pull.accessibilityLabel} scaleTo={0.99}>
            <NightCard glass padding={14} gap={4} style={{ alignItems: 'center' }}>
              <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: kit.barre, marginBottom: 6 }} />
              <Typo size={16} weight={700} center>
                {pull.title}
              </Typo>
              {pull.text ? (
                <Typo size={13} color={kit.texte2} center>
                  {pull.text}
                </Typo>
              ) : null}
            </NightCard>
          </Pressable>
        </At>
      ) : null}
    </Canvas>
  );
}
