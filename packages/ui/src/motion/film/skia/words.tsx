/**
 * Mots du film dessinés glyphe par glyphe (Skia) : mot en bandes qui se recalent, contour puis remplissage, mot qui
 * sert de fenêtre sur l'aplat suivant, colonne d'affiche, lettres qui tombent et s'éteignent, texte sur un cercle,
 * phrase douce qui sort du flou. Tout est une fonction de l'horloge du film.
 */
import { Blur, Fill, Group, Glyphs, type SkFont, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { useFilm } from '../context';
import { clamp01, eased, within, wobble } from '../timeline';
import { fitLine, type LineLayout, layoutLine, wrapBalanced } from './layout';
import { type FilmFace, useFilmAssets } from './stage';

/** Couleurs d'aberration chromatique : cyan et magenta, décalés de part et d'autre du mot. */
const ABERRATION = ['#00E5FF', '#FF2DAA'] as const;

/** Un glyphe seul, à l'origine (ligne de base), dans le repère courant. */
function G({ font, id, color, opacity, stroke }: { font: SkFont; id: number; color: string; opacity?: SharedValue<number> | number; stroke?: number }) {
  return (
    <Glyphs
      font={font}
      glyphs={[{ id, pos: vec(0, 0) }]}
      color={color}
      opacity={opacity}
      style={stroke ? 'stroke' : 'fill'}
      strokeWidth={stroke}
    />
  );
}

/** Une ligne entière (glyphes posés), à l'origine = début de la ligne de base. */
function Line({ layout, color, stroke, opacity, blendMode }: { layout: LineLayout; color: string; stroke?: number; opacity?: SharedValue<number> | number; blendMode?: 'screen' }) {
  const glyphs = useMemo(() => layout.glyphs.map((g) => ({ id: g.id, pos: vec(g.x, 0) })), [layout]);
  return (
    <Glyphs
      font={layout.font}
      glyphs={glyphs}
      color={color}
      opacity={opacity}
      style={stroke ? 'stroke' : 'fill'}
      strokeWidth={stroke}
      blendMode={blendMode}
    />
  );
}

/** Aberration chromatique autour d'une ligne : deux copies colorées décalées, `amount` en pt (0 : rien). */
function Aberration({ layout, amount, blendMode }: { layout: LineLayout; amount: SharedValue<number>; blendMode?: 'screen' }) {
  const left = useDerivedValue(() => [{ translateX: -amount.value }, { translateY: amount.value * 0.3 }]);
  const right = useDerivedValue(() => [{ translateX: amount.value }, { translateY: -amount.value * 0.3 }]);
  const shown = useDerivedValue<number>(() => (amount.value > 0.2 ? (blendMode ? 0.9 : 0.75) : 0));
  return (
    <>
      <Group transform={left}>
        <Line layout={layout} color={ABERRATION[0]} opacity={shown} blendMode={blendMode} />
      </Group>
      <Group transform={right}>
        <Line layout={layout} color={ABERRATION[1]} opacity={shown} blendMode={blendMode} />
      </Group>
    </>
  );
}

export interface SkBandsProps {
  text: string;
  face: FilmFace;
  from: number;
  to: number;
  color: string;
  /** Fond sur lequel le mot est posé : décide du mélange de l'aberration (sur la nuit : lumière ajoutée). */
  onLight?: boolean;
  /** Largeur remplie, fraction de l'écran. */
  fill?: number;
  /** Étirement vertical (1 : aucun). */
  stretch?: number;
  /** Nombre de bandes horizontales. */
  bands?: number;
  /** Instant où les bandes se recalent (ms). */
  snapAt: number;
  y?: number;
}

/**
 * Mot découpé en bandes horizontales qui arrivent décalées (gauche, droite, en alternance) et se recalent d'un coup
 * sec sur le temps ; aberration chromatique au choc, puis le mot grossit à peine jusqu'à la coupe.
 */
export function SkBands({ text, face, from, to, color, onLight, fill = 0.92, stretch = 2.6, bands = 9, snapAt, y = 0.5 }: SkBandsProps) {
  const { clock, width, height } = useFilm();
  const { faces } = useFilmAssets();
  const layout = useMemo(() => fitLine(faces[face], face, text, width * fill, 400), [faces, face, text, width, fill]);
  const h = layout.cap * stretch;
  const top = y * height - h / 2;
  const left = (width - layout.width) / 2;
  const shown = useDerivedValue<number>(() => (within(clock.value, from, to) ? 1 : 0));
  const whole = useDerivedValue(() => {
    const u = clock.value - snapAt;
    const hit = u >= 0 ? 0.06 * wobble(u, 220, 100) : 0;
    const drift = 1 + 0.05 * clamp01((clock.value - snapAt) / 900);
    return [{ translateX: width / 2 }, { translateY: y * height }, { scaleX: drift * (1 + hit) }, { scaleY: drift * (1 - hit) }, { translateX: -width / 2 }, { translateY: -y * height }];
  });
  const aberration = useDerivedValue(() => {
    const u = clock.value - snapAt;
    return u < -200 || u > 500 ? 0 : 7 * Math.max(0, 1 - Math.abs(u) / 500);
  });
  return (
    <Group opacity={shown} transform={whole}>
      {/* Aberration derrière le mot : sur un fond clair, deux échos de couleur ; sur la nuit, une lumière qui s'ajoute. */}
      <Group transform={[{ translateX: left }, { translateY: top + h }, { scaleY: stretch }]}>
        <Aberration layout={layout} amount={aberration} blendMode={onLight ? undefined : 'screen'} />
      </Group>
      {Array.from({ length: bands }, (_, i) => (
        <Band key={i} index={i} bands={bands} layout={layout} color={color} top={top} h={h} left={left} stretch={stretch} from={from} snapAt={snapAt} width={width} />
      ))}
    </Group>
  );
}

function Band({ index, bands, layout, color, top, h, left, stretch, from, snapAt, width }: { index: number; bands: number; layout: LineLayout; color: string; top: number; h: number; left: number; stretch: number; from: number; snapAt: number; width: number }) {
  const { clock } = useFilm();
  const bandH = h / bands;
  const dir = index % 2 === 0 ? 1 : -1;
  const reach = (0.25 + ((index * 37) % 5) * 0.1) * width;
  const transform = useDerivedValue(() => {
    const t = clock.value;
    // Avant le recalage : les bandes glissent vers leur place sans l'atteindre ; au temps, elles s'y collent.
    const approach = clamp01((t - from) / Math.max(1, snapAt - from));
    const off = t < snapAt ? dir * reach * (1 - 0.7 * eased('out', approach, 1)) : dir * reach * 0.3 * (1 - eased('snap', (t - snapAt) / 140, 140));
    return [{ translateX: left + off }, { translateY: top + h }, { scaleY: stretch }];
  });
  // Bande : rectangle de découpe dans le repère de l'écran.
  const clip = useMemo(() => ({ x: -width, y: top + index * bandH - 0.5, width: width * 3, height: bandH + 1 }), [width, top, index, bandH]);
  return (
    <Group clip={clip}>
      <Group transform={transform}>
        <Line layout={layout} color={color} />
      </Group>
    </Group>
  );
}

export interface SkOutlineProps {
  text: string;
  face: FilmFace;
  from: number;
  to: number;
  /** Instant où le contour se remplit (ms). */
  fillAt: number;
  color: string;
  /** Hauteur des capitales visée, fraction de la hauteur de l'écran (le mot est étiré pour l'atteindre). */
  tall?: number;
  y?: number;
}

/**
 * Mot géant étroit, étiré en hauteur, qui traverse l'écran lettre par lettre en contour seul (chaque lettre entre par
 * la droite avec un léger retard sur la précédente), puis se remplit d'un coup sur le temps, aberration à l'appui.
 */
export function SkOutline({ text, face, from, to, fillAt, color, tall = 0.42, y = 0.5 }: SkOutlineProps) {
  const { clock, width, height } = useFilm();
  const { faces } = useFilmAssets();
  const layout = useMemo(() => fitLine(faces[face], face, text, width * 0.94, 600), [faces, face, text, width]);
  const stretch = Math.max(1, (tall * height) / layout.cap);
  const left = (width - layout.width) / 2;
  const base = y * height + (layout.cap * stretch) / 2;
  const shown = useDerivedValue<number>(() => (within(clock.value, from, to) ? 1 : 0));
  const filled = useDerivedValue(() => clamp01((clock.value - fillAt) / 70));
  const aberration = useDerivedValue(() => {
    const u = clock.value - fillAt;
    return u < 0 || u > 450 ? 0 : 9 * (1 - u / 450);
  });
  const stroke = Math.max(2, layout.size * 0.022);
  return (
    <Group opacity={shown}>
      {layout.glyphs.map((g, i) => (
        <OutlineGlyph key={i} font={layout.font} id={g.id} x={left + g.x} base={base} stretch={stretch} index={i} count={layout.glyphs.length} from={from} fillAt={fillAt} color={color} stroke={stroke} filled={filled} width={width} />
      ))}
      <Group transform={[{ translateX: left }, { translateY: base }, { scaleY: stretch }]}>
        <Aberration layout={layout} amount={aberration} blendMode="screen" />
      </Group>
    </Group>
  );
}

function OutlineGlyph({ font, id, x, base, stretch, index, count, from, fillAt, color, stroke, filled, width }: { font: SkFont; id: number; x: number; base: number; stretch: number; index: number; count: number; from: number; fillAt: number; color: string; stroke: number; filled: SharedValue<number>; width: number }) {
  const { clock } = useFilm();
  // Lettre par lettre : chacune part 40 ms après la précédente et se pose en 250 ms, toutes avant le remplissage.
  const start = from + index * Math.min(40, (fillAt - from - 260) / Math.max(1, count));
  const transform = useDerivedValue(() => {
    const u = clock.value - start;
    const p = eased('snap', u / 250, 250);
    const off = (1 - p) * (width * 1.1);
    // Vitesse : la lettre s'étire en largeur tant qu'elle file.
    const speed = Math.max(0, 1 - p);
    return [{ translateX: x + off }, { translateY: base }, { scaleY: stretch }, { scaleX: 1 + speed * 0.8 }];
  });
  const outline = useDerivedValue(() => (clock.value >= start ? 1 - filled.value : 0));
  const solid = useDerivedValue(() => (clock.value >= start ? filled.value : 0));
  return (
    <Group transform={transform}>
      <G font={font} id={id} color={color} opacity={outline} stroke={stroke} />
      <G font={font} id={id} color={color} opacity={solid} />
    </Group>
  );
}

export interface SkWindowProps {
  text: string;
  face: FilmFace;
  from: number;
  /** L'aplat couvre tout l'écran à cet instant (ms). */
  fullAt: number;
  /** Couleur de l'aplat vu à travers le mot. */
  color: string;
  /** Lettre dans laquelle on plonge (indice dans le mot). */
  dive?: number;
}

/**
 * Le mot sert de fenêtre : l'aplat suivant n'apparaît d'abord qu'à travers ses lettres, puis on plonge dans l'une
 * d'elles jusqu'à ce que l'aplat remplisse l'écran.
 */
export function SkWindow({ text, face, from, fullAt, color, dive = 0 }: SkWindowProps) {
  const { clock, width, height } = useFilm();
  const { faces } = useFilmAssets();
  const layout = useMemo(() => fitLine(faces[face], face, text, width * 0.92, 400), [faces, face, text, width]);
  const stretch = 1.5;
  const left = (width - layout.width) / 2;
  const base = height / 2 + (layout.cap * stretch) / 2;
  const target = layout.glyphs[Math.min(dive, layout.glyphs.length - 1)]!;
  // Point visé : le milieu du trait de la lettre (on y entre comme dans un tunnel).
  const fx = left + target.x + target.w * 0.18;
  const fy = height / 2;
  const shown = useDerivedValue<number>(() => (within(clock.value, from, fullAt) ? 1 : 0));
  const transform = useDerivedValue(() => {
    const p = clamp01((clock.value - from - 120) / Math.max(1, fullAt - from - 120));
    const s = 1 + 60 * eased('in', p, 1);
    return [{ translateX: fx }, { translateY: fy }, { scale: s }, { translateX: -fx }, { translateY: -fy }];
  });
  return (
    <Group opacity={shown} transform={transform} layer>
      <Group transform={[{ translateX: left }, { translateY: base }, { scaleY: stretch }]}>
        <Line layout={layout} color="#FFFFFF" />
      </Group>
      <Fill color={color} blendMode="srcIn" />
    </Group>
  );
}

export interface SkTickerProps {
  text: string;
  face: FilmFace;
  from: number;
  to: number;
  color: string;
  /** Durée du défilement rapide avant que la ligne du centre se pose. */
  settle?: number;
}

/**
 * Colonne d'affiche : le mot répété, une ligne pleine sur deux en contour, qui défile vite vers le haut puis pose la
 * ligne du centre ; les lignes paires et impaires glissent en sens contraire, doucement, jusqu'à la coupe.
 */
export function SkTicker({ text, face, from, to, color, settle = 650 }: SkTickerProps) {
  const { clock, width, height } = useFilm();
  const { faces } = useFilmAssets();
  const layout = useMemo(() => fitLine(faces[face], face, text, width * 0.94, 400), [faces, face, text, width]);
  const row = layout.cap * 1.12;
  const travel = 7 * row;
  const above = Math.ceil(height / 2 / row) + 2;
  const below = Math.ceil((height / 2 + travel) / row) + 2;
  const left = (width - layout.width) / 2;
  const shown = useDerivedValue<number>(() => (within(clock.value, from, to) ? 1 : 0));
  const scroll = useDerivedValue(() => {
    const u = clock.value - from;
    const s = travel * (1 - eased('out', u / settle, settle));
    return [{ translateY: s }];
  });
  const rows = Array.from({ length: above + below + 1 }, (_, i) => i - above);
  return (
    <Group opacity={shown} transform={scroll}>
      {rows.map((r) => (
        <TickerRow key={r} r={r} layout={layout} color={color} y={height / 2 + layout.cap / 2 + r * row} left={left} from={from} settle={settle} />
      ))}
    </Group>
  );
}

function TickerRow({ r, layout, color, y, left, from, settle }: { r: number; layout: LineLayout; color: string; y: number; left: number; from: number; settle: number }) {
  const { clock } = useFilm();
  const dir = r % 2 === 0 ? 1 : -1;
  const transform = useDerivedValue(() => {
    const u = Math.max(0, clock.value - from - settle);
    return [{ translateX: left + (r === 0 ? 0 : dir * u * 0.05) }, { translateY: y }];
  });
  const outline = r !== 0 && r % 2 !== 0;
  return (
    <Group transform={transform}>
      <Line layout={layout} color={color} stroke={outline ? Math.max(1.5, layout.size * 0.02) : undefined} opacity={r === 0 ? 1 : 0.55} />
    </Group>
  );
}

export interface SkFallProps {
  /** Lignes en capitales ; chaque ligne remplit la largeur à son propre corps (affiche). */
  lines: readonly string[];
  face: FilmFace;
  /** Première ligne qui tombe ; une ligne par `step` ms. */
  from: number;
  step: number;
  to: number;
  color: string;
  max?: number;
  /** Les lettres s'éteignent une à une à partir de `from`, une toutes les `step` ms (sauf la dernière). */
  extinguish: { from: number; step: number };
  /** La dernière lettre (le point) ne s'éteint pas : elle prend `color` et glisse au centre de l'écran, de `at` à `at + duration`. */
  keep: { color: string; at: number; duration: number; size: number };
}

/**
 * Lettres qui tombent du haut, rebondissent et s'empilent ligne par ligne sur les temps ; puis elles s'éteignent une à
 * une en grésillant, et le point final, seul resté, devient le point jaune du film.
 */
export function SkFall({ lines, face, from, step, to, color, max = 150, extinguish, keep }: SkFallProps) {
  const { width, height } = useFilm();
  const { faces } = useFilmAssets();
  const layouts = useMemo(() => lines.map((l) => fitLine(faces[face], face, l, width * 0.86, max)), [faces, face, lines, width, max]);
  const gap = 0.12;
  const total = layouts.reduce((h, l) => h + l.cap, 0) + gap * layouts[0]!.cap * (layouts.length - 1);
  let y = height / 2 - total / 2;
  const placed: { font: SkFont; id: number; x: number; base: number; line: number; index: number; w: number; cap: number }[] = [];
  layouts.forEach((l, li) => {
    y += l.cap;
    l.glyphs.forEach((g, gi) => placed.push({ font: l.font, id: g.id, x: (width - l.width) / 2 + g.x, base: y, line: li, index: gi, w: g.w, cap: l.cap }));
    y += gap * l.cap;
  });
  const lastIndex = placed.length - 1;
  // Ordre d'extinction : une permutation fixe (même rendu à chaque lecture), la dernière lettre exclue.
  const order = useMemo(() => {
    const ids = placed.slice(0, lastIndex).map((_, i) => i);
    return ids.sort((a, b) => ((a * 7919) % 13) - ((b * 7919) % 13) || a - b);
  }, [placed.length, lastIndex]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Group>
      {placed.map((p, i) => (
        <FallGlyph
          key={i}
          p={p}
          landAt={from + p.line * step + p.index * 34}
          to={to}
          color={color}
          outAt={i === lastIndex ? null : extinguish.from + order.indexOf(i) * extinguish.step}
          keep={i === lastIndex ? keep : null}
          width={width}
          height={height}
        />
      ))}
    </Group>
  );
}

function FallGlyph({ p, landAt, to, color, outAt, keep, width, height }: { p: { font: SkFont; id: number; x: number; base: number; w: number; cap: number; index: number }; landAt: number; to: number; color: string; outAt: number | null; keep: SkFallProps['keep'] | null; width: number; height: number }) {
  const { clock } = useFilm();
  const drop = height * 0.55 + (p.index % 3) * 40;
  const spin = ((p.index % 5) - 2) * 0.12;
  const end = keep ? keep.at + keep.duration : to;
  const transform = useDerivedValue(() => {
    const t = clock.value;
    // Chute (gravité) jusqu'au sol, puis rebond amorti.
    const fallMs = 260;
    const u = t - (landAt - fallMs);
    let dy: number;
    if (u < fallMs) {
      const q = clamp01(u / fallMs);
      dy = -drop * (1 - q * q);
    } else {
      dy = -Math.abs(wobble(u - fallMs, 300, 110)) * p.cap * 0.22;
    }
    const rot = u < fallMs ? spin * (1 - clamp01(u / fallMs)) : 0;
    let x = p.x + p.w / 2;
    let y = p.base + dy;
    let s = 1;
    if (keep && t > keep.at) {
      // Le point glisse au centre, et devient le point du film (sa taille finale : `keep.size`).
      const k = eased('inOut', (t - keep.at) / keep.duration, keep.duration);
      x = x + (width / 2 - x) * k;
      y = y + (height / 2 + p.w * 0.2 - y) * k;
      s = 1 + (keep.size / Math.max(1, p.w * 0.45) - 1) * k;
    }
    return [{ translateX: x }, { translateY: y }, { rotate: rot }, { scale: s }, { translateX: -p.w / 2 }];
  });
  const opacity = useDerivedValue(() => {
    const t = clock.value;
    if (t < landAt - 260 || t >= end) return 0;
    if (outAt !== null && t >= outAt) {
      // Grésille puis s'éteint.
      const u = t - outAt;
      return u > 140 ? 0 : u < 40 ? 0.25 : u < 80 ? 0.85 : 0.15;
    }
    return 1;
  });
  const tint = useDerivedValue(() => (keep && clock.value > keep.at ? keep.color : color));
  return (
    <Group transform={transform} opacity={opacity}>
      <Glyphs font={p.font} glyphs={[{ id: p.id, pos: vec(0, 0) }]} color={tint} />
    </Group>
  );
}

export interface SkOrbitProps {
  text: string;
  /** Lettres une à une à partir de `from`, une toutes les `step` ms ; aspirées par le point de `collapse` à `to`. */
  from: number;
  step: number;
  collapse: number;
  to: number;
  color: string;
  /** Rayon du cercle (pt) et corps. */
  radius: number;
  size: number;
}

/** Texte qui tourne sur un cercle autour du point jaune, lettre à lettre, puis s'enroule et disparaît dans le point. */
export function SkOrbit({ text, from, step, collapse, to, color, radius, size }: SkOrbitProps) {
  const { width, height } = useFilm();
  const { faces } = useFilmAssets();
  const layout = useMemo(() => layoutLine(faces.soft, 'soft', text, size), [faces, text, size]);
  return (
    <Group>
      {layout.glyphs.map((g, i) => (
        <OrbitGlyph key={i} font={layout.font} id={g.id} offset={g.x + g.w / 2 - layout.width / 2} w={g.w} at={from + i * step} collapse={collapse} to={to} color={color} radius={radius} cx={width / 2} cy={height / 2} />
      ))}
    </Group>
  );
}

function OrbitGlyph({ font, id, offset, w, at, collapse, to, color, radius, cx, cy }: { font: SkFont; id: number; offset: number; w: number; at: number; collapse: number; to: number; color: string; radius: number; cx: number; cy: number }) {
  const { clock } = useFilm();
  const transform = useDerivedValue(() => {
    const t = clock.value;
    const c = clamp01((t - collapse) / Math.max(1, to - collapse));
    const r = radius * (1 - eased('in', c, 1));
    // Le cercle tourne de plus en plus vite en s'enroulant.
    const spin = (t / 1000) * 0.9 + c * c * 3.5;
    const a = -Math.PI / 2 + offset / radius + spin;
    const pop = 1 + 0.5 * wobble(t - at, 200, 70) * (t >= at ? 1 : 0);
    return [{ translateX: cx + Math.cos(a) * r }, { translateY: cy + Math.sin(a) * r }, { rotate: a + Math.PI / 2 }, { scale: pop * (1 - c * 0.7) }, { translateX: -w / 2 }, { translateY: 6 }];
  });
  const opacity = useDerivedValue<number>(() => (clock.value >= at && clock.value < to ? 1 : 0));
  return (
    <Group transform={transform} opacity={opacity}>
      <G font={font} id={id} color={color} />
    </Group>
  );
}

export interface SkSoftProps {
  text: string;
  from: number;
  to: number;
  step: number;
  color: string;
  size: number;
  /** Centre vertical du bloc (fraction de l'écran) et largeur (fraction). */
  y: number;
  maxWidth?: number;
}

/** Phrase douce (Open Runde, droit, fin) : chaque mot sort du flou en montant, la phrase s'efface en fin de scène. */
export function SkSoft({ text, from, to, step, color, size, y, maxWidth = 0.86 }: SkSoftProps) {
  const { width, height } = useFilm();
  const { faces } = useFilmAssets();
  const lines = useMemo(() => wrapBalanced(faces.soft, 'soft', text, size, width * maxWidth), [faces, text, size, width, maxWidth]);
  const lead = size * 1.12;
  const top = y * height - (lines.length * lead) / 2 + size * 0.8;
  const space = useMemo(() => layoutLine(faces.soft, 'soft', ' ', size).width, [faces, size]);
  let index = 0;
  return (
    <Group>
      {lines.map((line, l) => {
        const words = line.glyphs.reduce<{ start: number; end: number }[]>((acc, g, gi) => {
          if (g.char === ' ') acc.push({ start: gi + 1, end: gi + 1 });
          else acc[acc.length - 1]!.end = gi + 1;
          return acc;
        }, [{ start: 0, end: 0 }]);
        return words.map((wd, wi) => {
          const glyphs = line.glyphs.slice(wd.start, wd.end);
          const at = from + index++ * step;
          return <SoftWord key={`${l}-${wi}`} font={line.font} glyphs={glyphs} x={(width - line.width) / 2} y={top + l * lead} at={at} to={to} color={color} space={space} />;
        });
      })}
    </Group>
  );
}

function SoftWord({ font, glyphs, x, y, at, to, color }: { font: SkFont; glyphs: { id: number; x: number }[]; x: number; y: number; at: number; to: number; color: string; space: number }) {
  const { clock } = useFilm();
  const placed = useMemo(() => glyphs.map((g) => ({ id: g.id, pos: vec(g.x, 0) })), [glyphs]);
  const transform = useDerivedValue(() => {
    const p = eased('out', (clock.value - at) / 420, 420);
    return [{ translateX: x }, { translateY: y + (1 - p) * 14 }];
  });
  const opacity = useDerivedValue(() => {
    const t = clock.value;
    if (t < at || t >= to) return 0;
    return clamp01((t - at) / 260) * (1 - clamp01((t - (to - 260)) / 260));
  });
  const blur = useDerivedValue(() => 10 * (1 - eased('out', (clock.value - at) / 420, 420)));
  return (
    <Group transform={transform} opacity={opacity}>
      <Glyphs font={font} glyphs={placed} color={color}>
        <Blur blur={blur} />
      </Glyphs>
    </Group>
  );
}

export interface SkGrowWordProps {
  text: string;
  face: FilmFace;
  from: number;
  to: number;
  color: string;
  y: number;
  /**
   * Lettre qui se détache et grandit (indice) : elle part de `at`, arrive à `arrive` en `(x, y)` (fractions de l'écran),
   * rayon `r` (fraction de la largeur) ; elle repart à `back` et revient se loger, pleine, à sa place à `home`.
   */
  grow: { index: number; at: number; arrive: number; back: number; home: number; x: number; y: number; r: number };
}

/**
 * Mot qui claque en haut (il fonce et s'écrase, aberration au choc) ; une de ses lettres (le « O » de « NINO ») se
 * détache, grandit en anneau jusqu'au centre et devient le halo d'où sort le minimoa ; à sa place reste son contour ;
 * puis l'anneau revient se loger dans le mot et se remplit : le mot se lit de nouveau en entier.
 */
export function SkGrowWord({ text, face, from, to, color, y, grow }: SkGrowWordProps) {
  const { clock, width, height } = useFilm();
  const { faces } = useFilmAssets();
  const layout = useMemo(() => fitLine(faces[face], face, text, width * 0.9, 400), [faces, face, text, width]);
  const left = (width - layout.width) / 2;
  const base = y * height + layout.cap / 2;
  const g = layout.glyphs[Math.min(grow.index, layout.glyphs.length - 1)]!;
  const shown = useDerivedValue<number>(() => (within(clock.value, from, to) ? 1 : 0));
  const crush = useDerivedValue(() => {
    const u = clock.value - from;
    const rush = u < 150 ? 1 + 1.6 * (1 - eased('in', u / 150, 150)) : 1;
    // Choc à l'arrivée, puis petit rebond quand le O revient se loger.
    const hit = (u >= 150 ? 0.1 * wobble(u - 150, 210, 95) : 0) + (clock.value >= grow.home ? 0.07 * wobble(clock.value - grow.home, 200, 90) : 0);
    const cx = width / 2;
    const cy = y * height;
    return [{ translateX: cx }, { translateY: cy }, { scaleX: rush * (1 + hit) }, { scaleY: rush * (1 - hit) }, { translateX: -cx }, { translateY: -cy }];
  });
  const aberration = useDerivedValue(() => {
    const u = clock.value - from - 150;
    return u < 0 || u > 400 ? 0 : 6 * (1 - u / 400);
  });
  const others = useMemo(() => ({ ...layout, glyphs: layout.glyphs.filter((_, i) => i !== grow.index) }), [layout, grow.index]);
  const ox = left + g.x + g.w / 2;
  const oy = base - layout.cap / 2;
  const flying = useDerivedValue(() => {
    const t = clock.value;
    const k =
      t < grow.back
        ? eased('inOut', (t - grow.at) / Math.max(1, grow.arrive - grow.at), grow.arrive - grow.at)
        : 1 - eased('inOut', (t - grow.back) / Math.max(1, grow.home - grow.back), grow.home - grow.back);
    const x = ox + (grow.x * width - ox) * k;
    const yy = oy + (grow.y * height - oy) * k;
    const s = 1 + ((grow.r * width * 2) / Math.max(1, g.w) - 1) * k;
    return [{ translateX: x }, { translateY: yy }, { scale: s }, { translateX: -g.w / 2 }, { translateY: layout.cap / 2 }];
  });
  const flyOpacity = useDerivedValue(() => {
    const t = clock.value;
    if (t < from || t >= grow.home) return 0;
    // L'anneau s'efface en devenant le halo, puis réapparaît pour revenir dans le mot.
    if (t < grow.back) return 1 - clamp01((t - grow.arrive) / 300);
    return clamp01((t - grow.back) / 120);
  });
  const ghost = useDerivedValue<number>(() => (clock.value >= grow.at && clock.value < grow.home ? 1 : 0));
  const solidHome = useDerivedValue<number>(() => (clock.value < grow.at || clock.value >= grow.home ? 1 : 0));
  return (
    <Group opacity={shown}>
      <Group transform={crush}>
        <Group transform={[{ translateX: left }, { translateY: base }]}>
          <Line layout={others} color={color} />
          <Aberration layout={layout} amount={aberration} blendMode="screen" />
        </Group>
        <Group transform={[{ translateX: left + g.x }, { translateY: base }]}>
          <G font={layout.font} id={g.id} color={color} opacity={ghost} stroke={Math.max(1.5, layout.size * 0.02)} />
          <G font={layout.font} id={g.id} color={color} opacity={solidHome} />
        </Group>
      </Group>
      <Group transform={flying} opacity={flyOpacity}>
        <G font={layout.font} id={g.id} color={color} stroke={Math.max(1.5, layout.size * 0.02)} />
      </Group>
    </Group>
  );
}
