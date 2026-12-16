/**
 * Rencontres, carte plein écran (sur le modèle de TripBFF, en « nuit Minimoa ») : la vraie carte (Mapbox, repli Plans
 * d'Apple), le cercle de ta zone, toi au centre dans un anneau jaune, chaque minimoa de ta zone en pastille ronde avec
 * son halo (photo nette pour les cinq du jour, vignette floue pour les autres, le minimoa sans photo) et son minimoa en
 * petit ; en haut, la barre de ta ville et les puces de filtre ; en bas, le tiroir « N minimoas autour de toi », les
 * cartes des personnes et le bouton qui ouvre la suite. Positions toujours arrondies et décalées par le serveur,
 * jamais une distance. Sur le web (pas de carte réelle) : un plan de nuit dessiné, mêmes pastilles projetées.
 */
import type { Outfit, Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { At } from '../atoms/At';
import { Glyph, type GlyphName } from '../atoms/Glyph';
import { PetBadge } from '../atoms/PetBadge';
import { Pressable } from '../atoms/Pressable';
import { Typo } from '../atoms/Typo';
import { frameFor, spreadPins } from '../lib/spreadPins';
import { CtaButton, speciesRing } from '../molecules/NightKit';
import { AroundMap, type GeoPoint, HAS_REAL_MAP } from '../organisms/AroundMap';
import { Canvas } from './Canvas';

export interface MeetPhoto {
  url: string;
  /** Une des cinq photos nettes du jour ; sinon la vignette très floue du serveur. */
  sharp: boolean;
}

export interface MeetPin {
  key: string;
  /** Position arrondie et décalée par le serveur (jamais exacte, jamais en direct). */
  at: GeoPoint;
  photo?: MeetPhoto | null;
  species: Species | null;
  outfit?: Outfit | null;
  accessibilityLabel: string;
  onPress?: () => void;
}

export interface MeetCard {
  key: string;
  /** Prénom ; null pour une personne floue et anonyme (sans Minimoa+). */
  name: string | null;
  photo?: MeetPhoto | null;
  species: Species | null;
  outfit?: Outfit | null;
  /** Petite mention sous le prénom (« Même vision »). */
  tag?: string | null;
  accessibilityLabel: string;
  onPress?: () => void;
}

export interface MeetMapTemplateProps {
  geo: { center: GeoPoint; radiusKm: number };
  /** Clé publique Mapbox (style « nuit Minimoa ») ; absente : Plans d'Apple. */
  mapboxToken?: string | null;
  /** Minimoa+ : la carte se déplace et se zoome ; sans, figée sur ta zone. */
  interactive: boolean;
  me: { species: Species; outfit?: Outfit | null; photo?: string | null; accessibilityLabel: string };
  pins: readonly MeetPin[];
  /** Barre du haut : ta ville ou ta zone ; la toucher ouvre ses réglages. */
  place: { label: string; onPress: () => void; accessibilityHint?: string };
  chips: readonly { key: string; label: string; glyph?: GlyphName; active?: boolean; onPress: () => void }[];
  /** Sous les puces (mode discret, erreur). */
  notice?: ReactNode;
  sheet: {
    title: string;
    hint: string;
    cards: readonly MeetCard[];
    /** Rien à montrer dans le tiroir. */
    empty?: string | null;
    cta?: { label: string; onPress: () => void } | null;
  };
}

/** Hauteur du tiroir au-dessus des onglets (titre, cartes, bouton), et place réservée aux onglets. */
const SHEET_H = 318;
const TABS_H = 100;

/** Pastille ronde d'une personne : halo, anneau de son espèce, photo (ou son minimoa), minimoa en petit. */
function PinDisc({ p }: { p: MeetPin }) {
  const ring = p.species ? speciesRing[p.species] : kit.pointilleFort;
  const sharp = !!p.photo?.sharp;
  const d = sharp ? 62 : 54;
  const body = (
    <View style={{ width: d + 22, height: d + 22, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: d + 22, height: d + 22, borderRadius: (d + 22) / 2, backgroundColor: ring, opacity: sharp ? 0.28 : 0.16 }} />
      <View style={{ width: d, height: d, borderRadius: d / 2, borderWidth: 3, borderColor: sharp ? ring : kit.filetMedaillon, backgroundColor: kit.carte, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', shadowColor: kit.ombreMedaillon, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } }}>
        {p.photo ? (
          <Image source={{ uri: p.photo.url }} style={{ width: d - 6, height: d - 6 }} contentFit="cover" blurRadius={sharp ? 0 : 6} transition={160} />
        ) : p.species ? (
          <PetBadge species={p.species} outfit={p.outfit} size={d - 8} background={kit.carte} />
        ) : null}
      </View>
      {p.photo && p.species ? (
        <View style={{ position: 'absolute', right: 6, bottom: 6 }}>
          <PetBadge species={p.species} outfit={p.outfit} size={24} background={kit.carte} ring={ring} />
        </View>
      ) : null}
    </View>
  );
  return p.onPress ? (
    <Pressable onPress={p.onPress} accessibilityLabel={p.accessibilityLabel} hitSlop={4}>
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityRole="image" accessibilityLabel={p.accessibilityLabel}>
      {body}
    </View>
  );
}

function MeDisc({ me }: { me: MeetMapTemplateProps['me'] }) {
  return (
    <View style={{ width: 112, height: 112, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityRole="image" accessibilityLabel={me.accessibilityLabel}>
      <View style={{ position: 'absolute', width: 112, height: 112, borderRadius: 56, backgroundColor: kit.jaune, opacity: 0.18 }} />
      <View style={{ width: 88, height: 88, borderRadius: 44, borderWidth: 4, borderColor: kit.jaune, backgroundColor: kit.carte, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {me.photo ? <Image source={{ uri: me.photo }} style={{ width: 80, height: 80 }} contentFit="cover" /> : <PetBadge species={me.species} outfit={me.outfit} size={80} background={kit.carte} />}
      </View>
    </View>
  );
}

function Card({ c }: { c: MeetCard }) {
  const sharp = !!c.photo?.sharp;
  const body = (
    <View style={{ width: 116, height: 150, borderRadius: 24, overflow: 'hidden', backgroundColor: kit.surface, borderWidth: 1, borderColor: kit.filetCarte }}>
      {c.photo ? (
        <Image source={{ uri: c.photo.url }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} contentFit="cover" blurRadius={sharp ? 0 : 8} transition={160} />
      ) : c.species ? (
        <View style={{ position: 'absolute', left: 0, top: 10, right: 0, alignItems: 'center' }}>
          <PetBadge species={c.species} outfit={c.outfit} size={96} background={kit.surface} />
        </View>
      ) : null}
      <LinearGradient colors={['rgba(12,1,15,0)', kit.ombreTitre]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 74 }} />
      {c.species ? (
        <View style={{ position: 'absolute', left: 8, top: 8 }}>
          <PetBadge species={c.species} outfit={c.outfit} size={26} background={kit.carte} ring={speciesRing[c.species]} />
        </View>
      ) : null}
      <View style={{ position: 'absolute', left: 10, right: 8, bottom: 9, gap: 1 }}>
        {c.name ? (
          <Typo size={17} weight={800} numberOfLines={1}>
            {c.name}
          </Typo>
        ) : (
          <View style={{ height: 12, width: 64, borderRadius: 6, backgroundColor: kit.filetChamp, marginBottom: 3 }} />
        )}
        {c.tag ? (
          <Typo size={12} color={kit.texte2} numberOfLines={1}>
            {c.tag}
          </Typo>
        ) : null}
      </View>
    </View>
  );
  return c.onPress ? (
    <Pressable onPress={c.onPress} accessibilityLabel={c.accessibilityLabel} scaleTo={0.97}>
      {body}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={c.accessibilityLabel}>
      {body}
    </View>
  );
}

/** Web : un plan de nuit dessiné (aucune carte réelle), mêmes couleurs que le style Mapbox. */
const STREETS: readonly [number, number, number, number, number][] = [
  [-20, 160, 410, 90, 14],
  [-20, 380, 410, 460, 14],
  [80, -10, 150, 700, 10],
  [310, -10, 240, 700, 10],
  [-20, 270, 410, 240, 5],
  [190, 40, 360, 600, 5],
];

export function MeetMapTemplate({ geo, mapboxToken, interactive, me, pins, place, chips, notice, sheet }: MeetMapTemplateProps) {
  const { width, height } = useWindowDimensions();
  const sheetTop = height - SHEET_H - TABS_H;
  const c = kit.carteNuit;
  // Plan dessiné (web) : le cercle de ta zone entre la barre du haut et le tiroir.
  const mapTop = 170;
  const mapH = Math.max(160, sheetTop - mapTop);
  const cx = width / 2;
  const cy = mapTop + mapH / 2;
  // Cadre sur les gens présents (comme TripBFF), puis pastilles écartées : aucune n'en cache une autre ni toi.
  const frameKm = frameFor(geo.center, pins.map((p) => p.at), geo.radiusKm);
  const half = Math.min(width / 2 - 24, mapH / 2 - 10);
  const ptPerKm = half / frameKm;
  const placed = spreadPins(geo.center, pins, ptPerKm, 72, 92);
  const r = geo.radiusKm * ptPerKm;
  const project = (p: GeoPoint) => {
    const k = ptPerKm;
    const dx = (p.longitude - geo.center.longitude) * 111 * Math.cos((geo.center.latitude * Math.PI) / 180) * k;
    const dy = -(p.latitude - geo.center.latitude) * 111 * k;
    return { x: cx + dx, y: cy + dy };
  };
  return (
    <Canvas background={c.fond}>
      {HAS_REAL_MAP ? (
        <AroundMap
          center={geo.center}
          radiusKm={geo.radiusKm}
          me={<MeDisc me={me} />}
          people={placed.map((p) => ({ key: p.key, at: p.at, node: <PinDisc p={p} /> }))}
          frameKm={frameKm}
          interactive={interactive}
          padding={{ top: mapTop, bottom: height - sheetTop + 12 }}
          ring={kit.jaune}
          ringFill={kit.plan.cercle}
          mapboxToken={mapboxToken}
        />
      ) : (
        <>
          <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
            <Path d={`M-10 ${cy + half * 0.55} C ${width * 0.3} ${cy + half * 0.3}, ${width * 0.55} ${cy + half * 0.9}, ${width + 10} ${cy + half * 0.6} L ${width + 10} ${cy + half * 0.85} C ${width * 0.6} ${cy + half * 1.1}, ${width * 0.3} ${cy + half * 0.55}, -10 ${cy + half * 0.8} Z`} fill={c.eau} stroke={c.eauLueur} strokeOpacity={0.4} strokeWidth={2} />
            <Circle cx={cx - half * 0.45} cy={cy - half * 0.4} r={half * 0.28} fill={c.parc} stroke={c.parcLueur} strokeOpacity={0.5} strokeWidth={2} />
            {STREETS.map(([x1, y1, x2, y2, w], i) => (
              <Line key={i} x1={(x1 * width) / 390} y1={y1 + mapTop - 40} x2={(x2 * width) / 390} y2={y2 + mapTop - 40} stroke={w > 8 ? c.grandeRue : c.rue} strokeWidth={w} strokeLinecap="round" />
            ))}
            <Circle cx={cx} cy={cy} r={r} fill={kit.plan.cercle} stroke={kit.jaune} strokeWidth={2} strokeDasharray="3 9" strokeLinecap="round" />
          </Svg>
          {placed.map((p) => {
            const at = project(p.at);
            const half = (p.photo?.sharp ? 62 : 54) / 2 + 11;
            return (
              <View key={p.key} style={{ position: 'absolute', left: at.x - half, top: at.y - half }}>
                <PinDisc p={p} />
              </View>
            );
          })}
          <View style={{ position: 'absolute', left: cx - 56, top: cy - 56 }}>
            <MeDisc me={me} />
          </View>
        </>
      )}
      {/* Barre de la ville (TripBFF : le champ de recherche) et puces de filtre. */}
      <At top={58} left={16} right={16} gap={10}>
        <Pressable onPress={place.onPress} accessibilityRole="button" accessibilityLabel={place.label} accessibilityHint={place.accessibilityHint} scaleTo={0.99}>
          <View style={{ height: 54, borderRadius: 999, backgroundColor: kit.bandeau, borderWidth: 1, borderColor: kit.filetChamp, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, shadowColor: kit.ombreMedaillon, shadowOpacity: 1, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }}>
            <Glyph name="pin" size={22} color={kit.jaune} />
            <View style={{ flex: 1 }}>
              <Typo size={17} weight={600} numberOfLines={1}>
                {place.label}
              </Typo>
            </View>
            <Glyph name="down" size={18} color={kit.texte2} />
          </View>
        </Pressable>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }} style={{ marginRight: -16 }}>
          {chips.map((ch) => (
            <Pressable key={ch.key} onPress={ch.onPress} accessibilityRole="button" accessibilityState={{ selected: !!ch.active }} accessibilityLabel={ch.label} scaleTo={0.97}>
              <View style={{ height: 42, borderRadius: 999, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: ch.active ? kit.jaune : kit.bandeau, borderWidth: 1, borderColor: ch.active ? kit.jaune : kit.filetChamp }}>
                {ch.glyph ? <Glyph name={ch.glyph} size={16} color={ch.active ? kit.encreJaune : kit.blanc} /> : null}
                <Typo size={15} weight={600} color={ch.active ? kit.encreJaune : kit.blanc}>
                  {ch.label}
                </Typo>
              </View>
            </Pressable>
          ))}
        </ScrollView>
        {notice}
      </At>
      {/* Tiroir du bas : le nombre, les cartes, le bouton ; les onglets passent dessous. */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: sheetTop, bottom: 0, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: kit.carte, borderTopWidth: 1, borderColor: kit.filetCarte, paddingTop: 10, alignItems: 'center' }}>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: kit.filetBouton }} />
        <View style={{ marginTop: 14, paddingHorizontal: 20, alignItems: 'center', gap: 4 }}>
          <Typo size={24} weight="display" center accessibilityRole="header">
            {sheet.title}
          </Typo>
          <Typo size={14} color={kit.texte2} center>
            {sheet.hint}
          </Typo>
        </View>
        {sheet.cards.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14, alignSelf: 'stretch', flexGrow: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}>
            {sheet.cards.map((card) => (
              <Card key={card.key} c={card} />
            ))}
          </ScrollView>
        ) : (
          <View style={{ height: 150, marginTop: 14, justifyContent: 'center', paddingHorizontal: 32 }}>
            {sheet.empty ? (
              <Typo size={15} color={kit.texte2} center>
                {sheet.empty}
              </Typo>
            ) : null}
          </View>
        )}
        {sheet.cta ? (
          <View style={{ alignSelf: 'stretch', paddingHorizontal: 16, marginTop: 14 }}>
            <CtaButton label={sheet.cta.label} onPress={sheet.cta.onPress} />
          </View>
        ) : null}
      </View>
    </Canvas>
  );
}
