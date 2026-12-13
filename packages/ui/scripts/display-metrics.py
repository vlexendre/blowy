#!/usr/bin/env python3
"""
Chasse des caractères du film d'ouverture : écrit `src/motion/film/displayMetrics.ts`.

Le film fait remplir la largeur (ou la hauteur) de l'écran à un mot (« SWIPER. », « SCROLLEN. ») : la taille se calcule
avant le rendu à partir de la chasse de chaque signe, en millièmes de cadratin, et de la hauteur des capitales.
Trois caractères : les titres de la marque (Bricolage Grotesque 800), sa version étroite du film (Condensed, corps
optique 96) et l'italique de contraste (Instrument Serif). Relancer après un changement de police :
`python3 packages/ui/scripts/display-metrics.py` (fontTools).
"""
import os
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '../../../apps/mobile/assets/fonts')
OUT = os.path.join(HERE, '../src/motion/film/displayMetrics.ts')
FACES = {
    'display': 'bricolage/BricolageGrotesque_800ExtraBold.ttf',
    'condensed': 'bricolage/BricolageGrotesque_96pt_Condensed_800ExtraBold.ttf',
    'serif': 'instrument-serif/InstrumentSerif_400Regular_Italic.ttf',
}
CAPS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝŒ'
LOWER = 'abcdefghijklmnopqrstuvwxyzàáâãäçèéêëìíîïñòóôõöùúûüœ'
PUNCT = ' .,;:!?¿¡\'’"«»-–—&+/()…\u00a0'

lines = [
    '/**',
    ' * Chasse des caractères du film d\'ouverture, en millièmes de cadratin, hauteur des capitales et ascendante.',
    ' * Fichier écrit par `packages/ui/scripts/display-metrics.py` : ne pas modifier à la main.',
    ' */',
    'export interface FaceMetrics {',
    '  advance: Readonly<Record<string, number>>;',
    '  /** Repli pour un signe absent : le plus large (on ne déborde jamais). */',
    '  widest: number;',
    '  capHeight: number;',
    '  ascender: number;',
    '  descender: number;',
    '}',
    '',
    'export const FACE_METRICS: Readonly<Record<\'display\' | \'condensed\' | \'serif\', FaceMetrics>> = {',
]
for key, rel in FACES.items():
    font = TTFont(os.path.join(FONTS, rel))
    upm = font['head'].unitsPerEm
    cmap = font.getBestCmap()
    hmtx = font['hmtx']
    chars = CAPS + PUNCT + (LOWER if key == 'serif' else '')
    adv = {}
    for ch in chars:
        g = cmap.get(ord(ch))
        if g is not None:
            adv[ch] = round(hmtx[g][0] * 1000 / upm)
    os2 = font['OS/2']
    lines.append(f'  {key}: {{')
    lines.append('    advance: {')
    for ch, w in adv.items():
        k = ch.replace('\\', '\\\\').replace("'", "\\'").replace('\u00a0', '\\u00a0')
        lines.append(f"      '{k}': {w},")
    lines.append('    },')
    lines.append(f'    widest: {max(adv.values())},')
    lines.append(f'    capHeight: {round(os2.sCapHeight * 1000 / upm)},')
    lines.append(f"    ascender: {round(font['hhea'].ascent * 1000 / upm)},")
    lines.append(f"    descender: {round(-font['hhea'].descent * 1000 / upm)},")
    lines.append('  },')
lines.append('};')
lines.append('')
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
print(f'→ {os.path.relpath(OUT)}')
