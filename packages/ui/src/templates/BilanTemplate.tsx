import type { Species } from '@blowy/domain';
import { kit } from '@blowy/tokens';
import { useEffect, useMemo } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { At } from '../atoms/At';
import { Glow } from '../atoms/Glow';
import { PetImage } from '../atoms/PetImage';
import { Typo } from '../atoms/Typo';
import { Verre } from '../atoms/Verre';
import { useCanvasTop } from '../lib/canvas';
import { useReducedMotion } from '../lib/motion';
import { BeforeAfterGauge } from '../molecules/BeforeAfterGauge';
import { BottomBar, CtaButton } from '../molecules/NightKit';
import { FlyingStar } from '../motion/FlyingStar';
import { RollingNumber } from '../motion/RollingNumber';
import { impactsBefore, MAX_FLYING_STARS, starsTimeline, totalAfter, within } from '../motion/starsTimeline';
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

const backOut = (p: number): number => {
  'worklet';
  const c = 1.9;
  const x = p - 1;
  return 1 + (c + 1) * x * x * x + c * x * x;
};
const bump = (d: number, len: number): number => {
  'worklet';
  return d >= 0 && d <= len ? Math.sin((Math.PI * d) / len) : 0;
};

function useClock(end: number, at: number | undefined, reduced: boolean): SharedValue<number> {
  const t = useSharedValue(at ?? (reduced ? end : 0));
  useEffect(() => {
    if (at !== undefined) t.value = at;
    else if (reduced) t.value = end;
    else t.value = withTiming(end, { duration: end, easing: Easing.linear });
  }, [at, end, reduced, t]);
  return t;
}

/**
 * Bilan des réponses (W-B5b), un film de 2,5 à 3 s sur une seule horloge, puis le repos : le minimoa entre en rebond
 * et le halo s'ouvre ; une étoile de verre par réponse jaillit du bas et frappe la pastille, qui pulse et roule d'un
 * cran ; « + N ÉTOILES » claque et ses chiffres défilent ; les jauges passent de l'ancienne valeur à la nouvelle,
 * « plus net » à l'arrivée ; un éclat, le bouton monte. « Réduire les animations » : l'état final, directement.
 */
export function BilanTemplate(props: BilanTemplateProps) {
  const { species, petLabel, answers, stars, starsPrefix, starsSuffix, starsA11y, total, line, gauges, sharperLabel, steady, sentence, ctaLabel, onCta, onImpact, at } = props;
  const reduced = useReducedMotion();
  const tl = useMemo(() => starsTimeline(answers, gauges.length > 0), [answers, gauges.length]);
  const clock = useClock(tl.end, at, reduced);
  const { width, height } = useWindowDimensions();
  const pillTop = useCanvasTop(58);
  const flying = Math.min(MAX_FLYING_STARS, Math.max(0, Math.round(answers)));
  const target = { x: width - 16 - 22, y: pillTop + 22 };
  const pillFrom = total ? total.from : 0;
  const pillTo = total ? total.to : stars;

  useAnimatedReaction(
    () => impactsBefore(clock.value, tl.impacts),
    (k, prev) => {
      if (onImpact && prev !== null && k > prev && at === undefined) runOnJS(onImpact)();
    },
  );

  // Pastille : chaque impact la fait pulser et rouler d'un cran.
  const pillN = useDerivedValue(() => {
    let c = 0;
    for (let i = 0; i < tl.impacts.length; i++) c += within(clock.value, tl.impacts[i]!, tl.impacts[i]! + 160);
    return tl.impacts.length === 0 ? pillTo : pillFrom + ((pillTo - pillFrom) * c) / tl.impacts.length;
  });
  const pillStyle = useAnimatedStyle(() => {
    let b = 0;
    for (let i = 0; i < tl.impacts.length; i++) b = Math.max(b, bump(clock.value - tl.impacts[i]!, 220));
    return { transform: [{ scale: 1 + 0.16 * b }] };
  });
  const heroStyle = useAnimatedStyle(() => {
    const p = within(clock.value, tl.hero.start, tl.hero.end);
    return { opacity: Math.min(1, p * 3), transform: [{ translateY: 70 * (1 - backOut(p)) }, { scale: 0.72 + 0.28 * backOut(p) }] };
  });
  const haloStyle = useAnimatedStyle(() => {
    const p = within(clock.value, tl.hero.start, tl.hero.end + 200);
    const flash = bump(clock.value - tl.finale.start, tl.finale.end - tl.finale.start);
    return { opacity: p * (1 + 0.5 * flash), transform: [{ scale: 0.45 + 0.55 * p + 0.06 * flash }] };
  });
  const slamStyle = useAnimatedStyle(() => {
    const hit = within(clock.value, tl.slam.start, tl.slam.start + 170);
    const settle = within(clock.value, tl.slam.start + 170, tl.slam.end);
    const s = hit < 1 ? 1.7 - 0.8 * hit : 0.9 + 0.1 * backOut(settle);
    const squash = hit >= 1 && settle < 1 ? 0.14 * Math.sin(Math.PI * settle) : 0;
    return { opacity: clock.value >= tl.slam.start ? 1 : 0, transform: [{ scaleX: s * (1 + squash) }, { scaleY: s * (1 - squash) }] };
  });
  const titleN = useDerivedValue(() => stars * within(clock.value, tl.slam.start + 60, tl.slam.end));
  const restStyle = useAnimatedStyle(() => ({ opacity: within(clock.value, tl.slam.start + 120, tl.slam.end + 120) }));
  const ctaStyle = useAnimatedStyle(() => {
    const p = within(clock.value, tl.finale.start, tl.finale.end);
    return { opacity: p, transform: [{ translateY: 40 * (1 - backOut(p)) }] };
  });

  return (
    <Canvas>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, haloStyle]}>
        <Glow color={kit.or} size={640} top={40} opacity={0.36} />
      </Animated.View>
      <At top={82} center>
        <Animated.View style={heroStyle}>
          <PetImage species={species} mood="amour" size={300} accessibilityLabel={petLabel} />
        </Animated.View>
      </At>
      <At top={392} left={24} right={24} gap={8}>
        <Animated.View style={[{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }, slamStyle]} accessible accessibilityRole="header" accessibilityLabel={starsA11y}>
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
          <View style={{ paddingVertical: 14, paddingHorizontal: 16, backgroundColor: kit.carte, borderWidth: 1, borderColor: kit.filetCarte, borderRadius: 28, gap: 14 }}>
            {gauges.length === 0 ? (
              <Typo size={15} weight={700} center>
                {steady}
              </Typo>
            ) : (
              gauges.map((g, i) => <GaugeRowLabeled key={g.key} g={g} clock={clock} start={tl.gauges.start + i * 90} end={tl.gauges.end} sharperLabel={sharperLabel} />)
            )}
          </View>
        </Animated.View>
        <Animated.View style={restStyle}>
          <Typo size={14} leading={1.4} color={kit.texte2} center>
            {sentence}
          </Typo>
        </Animated.View>
      </At>
      {Array.from({ length: flying }, (_, i) => (
        <FlyingStar
          key={i}
          clock={clock}
          start={tl.starStarts[i]!}
          duration={tl.flight}
          from={{ x: width / 2 + (i % 2 === 0 ? -1 : 1) * (24 + ((i * 47) % 130)), y: height + 30 }}
          to={target}
          bend={(i % 2 === 0 ? -1 : 1) * (70 + ((i * 29) % 90))}
        />
      ))}
      <At top={58} right={16}>
        <Animated.View
          style={[{ height: 44, paddingLeft: 8, paddingRight: 14, borderRadius: 999, borderWidth: 1, borderColor: kit.filetTuile, backgroundColor: kit.carte, flexDirection: 'row', alignItems: 'center', gap: 6 }, pillStyle]}
        >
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

function GaugeRowLabeled({ g, clock, start, end, sharperLabel }: { g: BilanGauge; clock: SharedValue<number>; start: number; end: number; sharperLabel: string }) {
  const progress = useDerivedValue(() => within(clock.value, start, end));
  return <BeforeAfterGauge label={g.label} sharperLabel={sharperLabel} before={g.before} after={g.after} progress={progress} accessibilityLabel={g.accessibilityLabel} />;
}
