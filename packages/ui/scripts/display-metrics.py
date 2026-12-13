#!/usr/bin/env python3
"""
Chasse des capitales de la police des titres (Bricolage Grotesque 800) : écrit `src/motion/film/displayMetrics.ts`.

Le film d'ouverture fait remplir la largeur de l'écran à un mot (« SWIPER. », « SCROLLEN. ») : la taille se calcule
avant le rendu, à partir de la chasse de chaque lettre (en millièmes de cadratin). Relancer après un changement de
police : `python3 packages/ui/scripts/display-metrics.py` (fontTools).
"""
import os
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, '../../../apps/mobile/assets/fonts/bricolage/BricolageGrotesque_800ExtraBold.ttf')
OUT = os.path.join(HERE, '../src/motion/film/displayMetrics.ts')

CHARS = (
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕÖØÙÚÛÜÝŒ'
    ' .,;:!?¿¡\'’"«»-–—&+/()…'
)

font = TTFont(FONT)
upm = font['head'].unitsPerEm
cmap = font.getBestCmap()
hmtx = font['hmtx']
widths = {}
for ch in CHARS:
    glyph = cmap.get(ord(ch))
    if glyph is not None:
        widths[ch] = round(hmtx[glyph][0] * 1000 / upm)
widest = max(widths.values())

lines = [
    '/**',
    ' * Chasse des capitales de Bricolage Grotesque 800, en millièmes de cadratin. Fichier écrit par',
    ' * `packages/ui/scripts/display-metrics.py` : ne pas modifier à la main.',
    ' */',
    'export const DISPLAY_ADVANCE: Readonly<Record<string, number>> = {',
]
for ch, w in widths.items():
    key = ch.replace('\\', '\\\\').replace("'", "\\'")
    lines.append(f"  '{key}': {w},")
lines.append('};')
lines.append('')
lines.append('/** Repli pour un caractère absent de la table : la lettre la plus large (on ne déborde jamais). */')
lines.append(f'export const DISPLAY_ADVANCE_MAX = {widest};')
lines.append('')
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
print(f'{len(widths)} caractères → {os.path.relpath(OUT)}')
