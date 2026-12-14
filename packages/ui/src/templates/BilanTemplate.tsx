import type { Species } from '@blowy/domain';
import { kit, speciesHalo } from '@blowy/tokens';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, ReduceMotion, runOnJS, type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { At } from '../atoms/At';
import { Figure } from '../atoms/Figure';
import { Glow } from '../atoms/Glow';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { useCanvasTop } from '../lib/canvas';
import { useReducedMotion } from '../lib/motion';
import { BeforeAfterGauge } from '../molecules/BeforeAfterGauge';
import { BottomBar, CtaButton } from '../molecules/NightKit';
import { ShockRing, Sparks } from '../motion/film/bursts';
import { FlyingStar } from '../motion/film/GlassStar';
import { RollingNumber } from '../motion/film/RollingNumber';
import { impactsBefore, kick, KICK_MS, MAX_FLYING_STARS, span, starsTimeline } from '../motion/film/stars';
import { eased } from '../motion/film/timeline';
import { Canvas } from './Canvas';

export interface BilanGauge {
  key: string;
  label: string;
  before: number;
  after: number;
  accessibilityLabel: string;
}

export interface BilanTemplateProps {
  species: Species;
  petLabel: string;
  /** Réponses données (une étoile de verre par réponse, 12 au plus à l'écran). */
  answers: number;
  /** Étoiles gagnées (« + 15 ÉTOILES »). */
  stars: number;
  /** « + » et « étoiles » autour du nombre. */
  starsPrefix: string;
  starsSuffix: string;
  starsA11y: string;
  /** Total de la pastille, avant et après ; null s'il n'est pas connu (la pastille compte alors le gain seul). */
  total: { from: number; to: number; accessibilityLabel: string } | null;
  /** « 5 réponses. Ta vision est nette à 48 %. » */
  line: string;
  /** Les axes qui ont bougé ; vide : `steady` (« Ta vision se confirme. »). */
  gauges: readonly BilanGauge[];
  sharperLabel: string;
  steady: string;
  /** « Plus ta vision est nette, mieux Nino choisit qui te présenter. » */
  sentence: string;
  ctaLabel: string;
  onCta: () => void;
  /** Retour haptique à chaque impact d'étoile. */
  onImpact?: () => void;
  /** Horloge figée à cet instant (ms) : film image par image. */
  at?: number;
}

/** Une seule horloge (ms), de 0 à la fin du film ; « Réduire les animations » : directement la fin. */
function useClock(end: number, at: number | undefined, reduced: boolean): SharedValue<number> {
  const t = useSharedValue(at ?? (reduced ? end : 0));
  useEffect(() => {
    if (at !== undefined) t.value = at;
    else if (reduced) t.value = end;
    else t.value = withTiming(end, { duration: end, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
  }, [at, end, reduced, t]);
  return t;
}

/** Somme des rebonds en cours (sauts de Nino, pulsations) : 0 hors de leurs fenêtres. */
function kicks(t: number, at: readonly number[], len: number): number {
  'worklet';
  let k = 0;
  for (let i = 0; i < at.length; i++) k += kick(t, at[i]!, len);
  return k;
}

/** Pastilles des réponses : une rangée (deux au-delà de 7) dans le bas de l'écran, sur une nappe de lumière. */
const PILL = 46;
const PILL_GAP = 12;
function pillPositions(n: number, width: number, bottomY: number): { x: number; y: number }[] {
  const perRow = n > 7 ? Math.ceil(n / 2) : n;
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = row === 0 ? Math.min(perRow, n) : n - perRow;
    const col = i - row * perRow;
    const rowW = inRow * PILL + (inRow - 1) * PILL_GAP;
    return { x: (width - rowW) / 2 + col * (PILL + PILL_GAP) + PILL / 2, y: bottomY + (n > 7 ? (row - 0.5) * (PILL + 12) : 0) };
  });
}

function AnswerPill({ clock, x, y, light, launch, fade }: { clock: SharedValue<number>; x: number; y: number; light: number; launch: number; fade: number }) {
  const shell = useAnimatedStyle(() => {
    const t = clock.value;
    const on = t >= light ? eased('spring', (t - light) / 380, 380) : 0;
    const gone = span(t, fade, fade + 260);
    return { opacity: Math.min(1, on * 1.4) * (1 - gone), transform: [{ scale: 0.4 + 0.6 * on + 0.25 * kick(t, launch, 300) }] };
  });
  // Elle s'allume (étoile pleine), puis se vide quand son étoile part : il reste l'anneau.
  const star = useAnimatedStyle(() => {
    const t = clock.value;
    const lit = span(t, light + 60, light + 200);
    const left = span(t, launch - 20, launch + 60);
    return { opacity: lit * (1 - left), transform: [{ scale: 0.6 + 0.4 * lit }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.pill, { left: x - PILL / 2, top: y - PILL / 2 }, shell]}>
      <Animated.View style={star}>
        <Verre name="etoile" size={32} />
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Bilan des réponses (W-B5b) : un film de 2,5 à 3,5 s sur une seule horloge, puis le repos (la maquette, exactement).
 * Nino entre en pied et se pose, le halo s'ouvre ; en bas, une pastille par réponse s'allume ; chacune se change en
 * grande étoile de verre qui jaillit en arc, tourne, laisse une traînée et des éclats, et frappe la pastille du total
 * (pulsation, onde, éclats, toucher ; le total roule d'un cran avec un rebond) pendant que Nino saute et que le halo
 * gonfle ; « + N ÉTOILES » claque et ses chiffres défilent ; les jauges passent de l'ancienne valeur à la nouvelle,
 * « plus net » claque ; un éclat, le bouton monte. « Réduire les animations » : l'état final, directement.
 */
export function BilanTemplate(props: BilanTemplateProps) {
  const { species, petLabel, answers, stars, starsPrefix, starsSuffix, starsA11y, total, line, gauges, sharperLabel, steady, sentence, ctaLabel, onCta, onImpact, at } = props;
  const reduced = useReducedMotion();
  const tl = useMemo(() => starsTimeline(answers, gauges.length > 0), [answers, gauges.length]);
  const clock = useClock(tl.end, at, reduced);
  const { width } = useWindowDimensions();
  const pillTop = useCanvasTop(58);
  const heroTop = useCanvasTop(120);
  const pillsY = useCanvasTop(610);
  const flying = Math.min(MAX_FLYING_STARS, Math.max(0, Math.round(answers)));
  // Cible : l'étoile de la pastille du total (mesurée : sa largeur dépend du nombre).
  const [pillBox, setPillBox] = useState<{ x: number; w: number } | null>(null);
  const target = { x: pillBox ? pillBox.x + 8 + 14 : width - 16 - 70, y: pillTop + 22 };
  const pills = useMemo(() => pillPositions(flying, width, pillsY), [flying, width, pillsY]);
  const pillFrom = total ? total.from : 0;
  const pillTo = total ? total.to : stars;
  const landings = useMemo(() => tl.impacts.map((x) => x + 300), [tl]);

  useAnimatedReaction(
    () => impactsBefore(clock.value, tl.impacts),
    (k, prev) => {
      if (onImpact && prev !== null && k > prev && at === undefined) runOnJS(onImpact)();
    },
  );

  // Pastille du total : chaque impact la fait pulser et rouler d'un cran, avec un rebond (le compteur dépasse et revient).
  const pillN = useDerivedValue(() => {
    if (tl.impacts.length === 0) return pillTo;
    let c = 0;
    for (let i = 0; i < tl.impacts.length; i++) {
      const d = clock.value - tl.impacts[i]!;
      c += d <= 0 ? 0 : d >= 320 ? 1 : eased('spring', d / 320, 320);
    }
    return pillFrom + ((pillTo - pillFrom) * c) / tl.impacts.length;
  });
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.32 * Math.max(0, kicks(clock.value, tl.impacts, KICK_MS)) }] }));

  // Nino : entre en ressort, se pose ; saute à chaque impact (écrasé à l'atterrissage).
  const heroStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const p = span(t, tl.hero.start, tl.hero.end);
    const e = eased('spring', p, tl.hero.end - tl.hero.start);
    const land = kick(t, tl.hero.end, KICK_MS);
    let hop = 0;
    for (let i = 0; i < tl.impacts.length; i++) {
      const d = t - tl.impacts[i]!;
      if (d >= 0 && d < 300) hop = Math.max(hop, Math.sin((Math.PI * d) / 300));
    }
    const squash = 0.1 * land + 0.06 * kicks(t, landings, 320);
    return {
      opacity: Math.min(1, p * 3),
      transform: [{ translateY: 90 * (1 - e) - 26 * hop }, { scaleX: (0.7 + 0.3 * e) * (1 + squash) }, { scaleY: (0.7 + 0.3 * e) * (1 - squash) }],
    };
  });
  // Ombre de sa couleur sous ses pieds : elle se resserre quand il saute, s'efface avant la fin.
  const shadowStyle = useAnimatedStyle(() => {
    const t = clock.value;
    let hop = 0;
    for (let i = 0; i < tl.impacts.length; i++) {
      const d = t - tl.impacts[i]!;
      if (d >= 0 && d < 300) hop = Math.max(hop, Math.sin((Math.PI * d) / 300));
    }
    const p = span(t, tl.hero.start, tl.hero.end);
    return { opacity: p * (1 - span(t, tl.finale.start, tl.finale.end)) * (1 - 0.4 * hop), transform: [{ scaleX: 1 - 0.35 * hop }] };
  });
  const haloStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const p = span(t, tl.hero.start, tl.hero.end + 200);
    const swell = Math.max(0, kicks(t, tl.impacts, KICK_MS));
    const f = span(t, tl.finale.start, tl.finale.end);
    const flash = f >= 1 ? 0 : Math.sin(Math.PI * f);
    return { opacity: p * (1 + 0.3 * swell + 0.6 * flash), transform: [{ scale: 0.45 + 0.55 * p + 0.08 * swell + 0.08 * flash }] };
  });
  // « + N ÉTOILES » : fonce vers l'écran, s'écrase, rebondit ; ses chiffres défilent.
  const slamStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const u = t - tl.slam.start;
    if (u < 0) return { opacity: 0, transform: [{ scale: 2.4 }] };
    const rush = u < 140 ? 2.4 - 1.4 * eased('in', u / 140, 140) : 1;
    const hit = kick(t, tl.slam.start + 140, KICK_MS);
    return { opacity: Math.min(1, u / 60), transform: [{ scaleX: rush * (1 + 0.16 * hit) }, { scaleY: rush * (1 - 0.16 * hit) }] };
  });
  const titleN = useDerivedValue(() => stars * eased('out', span(clock.value, tl.slam.start + 60, tl.slam.end), 1));
  const restStyle = useAnimatedStyle(() => {
    const p = span(clock.value, tl.slam.start + 120, tl.slam.end + 120);
    return { opacity: p, transform: [{ translateY: 10 * (1 - p) }] };
  });
  const sharpHit = useDerivedValue(() => kick(clock.value, tl.gauges.end, KICK_MS));
  const ctaStyle = useAnimatedStyle(() => {
    const p = span(clock.value, tl.finale.start, tl.finale.end);
    return { opacity: p, transform: [{ translateY: 60 * (1 - eased('spring', p, tl.finale.end - tl.finale.start)) }] };
  });
  const pillShockAt = tl.impacts;
  // Nappe de lumière sous les pastilles : le bas de l'écran n'est jamais vide avant l'arrivée de la carte.
  const groundStyle = useAnimatedStyle(() => {
    const t = clock.value;
    const on = span(t, tl.pills[0] ?? tl.hero.start, (tl.pills[0] ?? tl.hero.start) + 300);
    const pulse = Math.max(0, kicks(t, tl.starStarts, 300));
    return { opacity: on * (1 - span(t, tl.slam.start, tl.slam.start + 300)) * (0.8 + 0.4 * pulse), transform: [{ scale: 0.9 + 0.1 * on + 0.05 * pulse }] };
  });

  return (
    <Canvas>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, haloStyle]}>
        <Glow color={kit.or} size={640} top={40} opacity={0.36} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.shadow, { top: heroTop + 228, left: width / 2 - 90 }, shadowStyle]}>
        <Svg width={180} height={34}>
          <Defs>
            <RadialGradient id="bilanShadow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={speciesHalo[species]} stopOpacity={0.55} />
              <Stop offset="1" stopColor={speciesHalo[species]} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={90} cy={17} rx={90} ry={17} fill="url(#bilanShadow)" />
        </Svg>
      </Animated.View>
      <At top={120} center>
        <Animated.View style={heroStyle}>
          <Figure species={species} pose="joie" crop="reaction" w={250} h={250} animated accessibilityLabel={petLabel} />
        </Animated.View>
      </At>
      <At top={392} left={24} right={24} gap={8}>
        <Animated.View style={[styles.slam, slamStyle]} accessible accessibilityRole="header" accessibilityLabel={starsA11y}>
          <Typo size={44} weight="display" upper leading={1.2}>
            {starsPrefix}
          </Typo>
          <RollingNumber n={titleN} from={0} to={stars} size={44} weight="display" accessibilityLabel={starsA11y} />
          <Typo size={44} weight="display" upper leading={1.2}>
            {starsSuffix}
          </Typo>
        </Animated.View>
        <Animated.View style={restStyle}>
          <Typo size={16} color={kit.texte2} center>
            {line}
          </Typo>
        </Animated.View>
      </At>
      <At top={506} left={16} right={16} gap={14}>
        <Animated.View style={restStyle}>
          <View style={styles.card}>
            {gauges.length === 0 ? (
              <Typo size={15} weight={700} center>
                {steady}
              </Typo>
            ) : (
              gauges.map((g, i) => <GaugeRowLabeled key={g.key} g={g} clock={clock} start={tl.gauges.start + i * 90} end={tl.gauges.end} sharperLabel={sharperLabel} hit={sharpHit} />)
            )}
          </View>
        </Animated.View>
        <Animated.View style={restStyle}>
          <Typo size={14} leading={1.4} color={kit.texte2} center>
            {sentence}
          </Typo>
        </Animated.View>
      </At>
      {flying > 0 ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, groundStyle]}>
          <Glow color={kit.or} size={460} top={380} opacity={0.32} />
        </Animated.View>
      ) : null}
      {pills.map((p, i) => (
        <AnswerPill key={i} clock={clock} x={p.x} y={p.y} light={tl.pills[i]!} launch={tl.starStarts[i]!} fade={tl.slam.start} />
      ))}
      {pills.map((p, i) => (
        <Sparks key={`l${i}`} clock={clock} at={[tl.starStarts[i]!]} x={p.x} y={p.y} color={kit.or} count={7} reach={44} duration={380} size={7} />
      ))}
      {Array.from({ length: flying }, (_, i) => (
        <FlyingStar key={i} clock={clock} start={tl.starStarts[i]!} duration={tl.flight} from={pills[i]!} to={target} size={84} launch={0.45} land={0.36} bend={(i % 2 === 0 ? -1 : 1) * (60 + ((i * 29) % 80))} />
      ))}
      <ShockRing clock={clock} at={pillShockAt} x={target.x} y={target.y} color={kit.jaune} radius={64} />
      <Sparks clock={clock} at={pillShockAt} x={target.x} y={target.y} color={kit.jaune} count={9} reach={62} />
      <At top={58} right={16}>
        <Animated.View style={[styles.total, pillStyle]} onLayout={(e) => setPillBox({ x: width - 16 - e.nativeEvent.layout.width, w: e.nativeEvent.layout.width })}>
          <Verre name="etoile" size={28} />
          <RollingNumber n={pillN} from={pillFrom} to={pillTo} size={16} weight={700} accessibilityLabel={total ? total.accessibilityLabel : starsA11y} />
        </Animated.View>
      </At>
      <BottomBar>
        <Animated.View style={ctaStyle}>
          <CtaButton label={ctaLabel} onPress={onCta} />
        </Animated.View>
      </BottomBar>
    </Canvas>
  );
}

function GaugeRowLabeled({ g, clock, start, end, sharperLabel, hit }: { g: BilanGauge; clock: SharedValue<number>; start: number; end: number; sharperLabel: string; hit: SharedValue<number> }) {
  const progress = useDerivedValue(() => eased('inOut', span(clock.value, start, end), 1));
  return <BeforeAfterGauge label={g.label} sharperLabel={sharperLabel} before={g.before} after={g.after} progress={progress} hit={hit} accessibilityLabel={g.accessibilityLabel} />;
}

const styles = StyleSheet.create({
  shadow: { position: 'absolute', width: 180, height: 34 },
  slam: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  card: { paddingVertical: 14, paddingHorizontal: 16, backgroundColor: kit.carte, borderWidth: 1, borderColor: kit.filetCarte, borderRadius: 28, gap: 14 },
  pill: {
    position: 'absolute',
    width: PILL,
    height: PILL,
    borderRadius: PILL / 2,
    backgroundColor: kit.carte,
    borderWidth: 1.5,
    borderColor: kit.jaune,
    alignItems: 'center',
    justifyContent: 'center',
  },
  total: { height: 44, paddingLeft: 8, paddingRight: 14, borderRadius: 999, borderWidth: 1, borderColor: kit.filetTuile, backgroundColor: kit.carte, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
