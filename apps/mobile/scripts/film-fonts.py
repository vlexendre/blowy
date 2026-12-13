#!/usr/bin/env python3
"""
Caractères du film d'ouverture (SIL OFL 1.1), écrits à partir de la version variable de Bricolage Grotesque :
instance statique Condensed ExtraBold en corps optique 96 (largeur 75, graisse 800, opsz 96), pour des mots géants
étroits qui remplissent la hauteur en restant dans la famille de la marque.

Source : `assets/fonts/bricolage/source/BricolageGrotesque-latin-variable.woff2` (axes opsz, wght, wdth ; fichier des
Google Fonts tel que publié par Fontsource, paquet npm `@fontsource-variable/bricolage-grotesque`, sous-ensemble
« latin » : couvre les accents de fr, en, es, pt, nl). Relancer : `python3 apps/mobile/scripts/film-fonts.py` (fontTools,
brotli). Vérifie aussi que chaque caractère du film couvre les lettres des cinq langues.
"""
import os
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '../assets/fonts')
SOURCE = os.path.join(FONTS, 'bricolage/source/BricolageGrotesque-latin-variable.woff2')
OUT = os.path.join(FONTS, 'bricolage/BricolageGrotesque_96pt_Condensed_800ExtraBold.ttf')
SERIF = os.path.join(FONTS, 'instrument-serif/InstrumentSerif_400Regular_Italic.ttf')

# Toutes les lettres des cinq langues (capitales et minuscules), ponctuation française et espagnole comprise.
NEEDED = (
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    'ÀÁÂÃÄÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜŒàáâãäçèéêëìíîïñòóôõöùúûüœ'
    '.,;:!?¿¡\'’«»-– \u00a0'
)

font = TTFont(SOURCE)
instance = instantiateVariableFont(font, {'wdth': 75, 'opsz': 96, 'wght': 800})
instance.flavor = None
names = instance['name']
for rec in list(names.names):
    if rec.nameID in (1, 3, 4, 6, 16, 17, 21, 22, 25):
        names.removeNames(nameID=rec.nameID)
names.setName('Bricolage Grotesque 96pt Condensed ExtraBold', 1, 3, 1, 0x409)
names.setName('Regular', 2, 3, 1, 0x409)
names.setName('BricolageGrotesque96ptCondensed-ExtraBold;film', 3, 3, 1, 0x409)
names.setName('Bricolage Grotesque 96pt Condensed ExtraBold', 4, 3, 1, 0x409)
names.setName('BricolageGrotesque96ptCondensed-ExtraBold', 6, 3, 1, 0x409)
instance.save(OUT)
print(f'écrit {os.path.relpath(OUT)}')

missing = False
for path in (OUT, SERIF):
    cmap = TTFont(path).getBestCmap()
    absent = [c for c in NEEDED if ord(c) not in cmap]
    print(f'{os.path.basename(path)} : {len(NEEDED) - len(absent)}/{len(NEEDED)} signes', '' if not absent else f'manquants {absent}')
    missing = missing or bool(absent)
sys.exit(1 if missing else 0)
