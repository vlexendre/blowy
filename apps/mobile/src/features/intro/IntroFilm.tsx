/**
 * Le film d'ouverture assemblé : chaque élément de la partition devient un composant Skia du kit
 * (`@blowy/ui/film-skia`), dans l'ordre de la partition (les derniers par-dessus), tous calés sur l'horloge du
 * `FilmTemplate`. Module chargé seulement quand le film joue, une fois Skia prêt (sur le web : CanvasKit).
 */
import { Skia } from '@shopify/react-native-skia';
import { filmFont } from '@blowy/tokens';
import {
  type FilmFaces,
  type FilmImages,
  FilmStage,
  SkBands,
  SkFall,
  SkFlood,
  SkGlow,
  SkGrain,
  SkGrowWord,
  SkOrbit,
  SkOutline,
  SkPet,
  SkRipples,
  SkShock,
  SkSoft,
  SkTicker,
  SkWindow,
  warmFilmShaders,
} from '@blowy/ui/film-skia';
import { Asset } from 'expo-asset';

import { intro } from '@/locales/intro';

import { CUES, type IntroCue, PET_POSES_USED, poseKey } from './partition';
import { introPoseImage } from './preload';

const white = '#FFFFFF';

/** Fichiers des caractères du film (noms dans `filmFont` de `@blowy/tokens`). */
const FACE_FILES: Record<keyof typeof filmFont, number> = {
  display: require('../../../assets/fonts/bricolage/BricolageGrotesque_800ExtraBold.ttf'),
  condensed: require('../../../assets/fonts/bricolage/BricolageGrotesque_96pt_Condensed_800ExtraBold.ttf'),
  soft: require('../../../assets/fonts/open-runde/OpenRunde_400Regular.ttf'),
};

async function readAsset(module: number) {
  const asset = Asset.fromModule(module);
  await asset.downloadAsync();
  return Skia.Data.fromURI(asset.localUri ?? asset.uri);
}

/** Caractères et images du film, lus et décodés par Skia avant le départ. */
export async function loadFilmAssets(): Promise<{ faces: FilmFaces; images: FilmImages }> {
  // Shaders compilés ici : une erreur tombe dans le `catch` du chargement (pas de film), pas pendant le dessin.
  warmFilmShaders();
  const faceEntries = await Promise.all(
    (Object.keys(FACE_FILES) as (keyof typeof filmFont)[]).map(async (name) => {
      const face = Skia.Typeface.MakeFreeTypeFaceFromData(await readAsset(FACE_FILES[name]));
      if (!face) throw new Error(`face:${filmFont[name]}`);
      return [name, face] as const;
    }),
  );
  const imageEntries = await Promise.all(
    PET_POSES_USED.map(async ({ species, pose }) => {
      const image = Skia.Image.MakeImageFromEncoded(await readAsset(introPoseImage(species, pose)));
      if (!image) throw new Error(`image:${species}_${pose}`);
      return [poseKey(species, pose), image] as const;
    }),
  );
  return { faces: Object.fromEntries(faceEntries) as unknown as FilmFaces, images: Object.fromEntries(imageEntries) };
}

/** Lettre à détacher ou dans laquelle plonger : la dernière occurrence de `letter`, sinon la première lettre. */
const letterIndex = (text: string, letter: string, last: boolean) => {
  const chars = [...text];
  const i = last ? chars.lastIndexOf(letter) : chars.indexOf(letter);
  return i < 0 ? 0 : i;
};

function Cue({ cue }: { cue: IntroCue }) {
  switch (cue.kind) {
    case 'flood':
      return <SkFlood from={cue.from} to={cue.to} color={cue.color} entry={cue.entry} duration={cue.duration} />;
    case 'grain':
      return <SkGrain from={cue.from} to={cue.to} amount={cue.amount} />;
    case 'glow':
      return <SkGlow kind={cue.glow} color={cue.color} size={cue.size} strength={cue.strength} track={cue.track} pulse={cue.pulse} />;
    case 'ripples':
      return <SkRipples at={cue.at} color={cue.color} reach={cue.reach} />;
    case 'shock':
      return <SkShock at={cue.at} color={cue.color} y={cue.y} />;
    case 'orbit':
      return <SkOrbit text={intro[cue.text]} from={cue.from} step={cue.step} collapse={cue.collapse} to={cue.to} color={white} radius={cue.radius} size={cue.size} />;
    case 'bands':
      return <SkBands text={intro[cue.text]} face={cue.face} from={cue.from} to={cue.to} snapAt={cue.snapAt} color={cue.color} onLight={cue.onLight} />;
    case 'outline':
      return <SkOutline text={intro[cue.text]} face={cue.face} from={cue.from} to={cue.to} fillAt={cue.fillAt} color={cue.color} tall={cue.tall} />;
    case 'window':
      return <SkWindow text={intro[cue.text]} face={cue.face} from={cue.from} fullAt={cue.fullAt} color={cue.color} dive={letterIndex(intro[cue.text], cue.diveInto, false)} />;
    case 'ticker':
      return <SkTicker text={intro[cue.text]} face={cue.face} from={cue.from} to={cue.to} color={cue.color} />;
    case 'fall':
      return <SkFall lines={intro[cue.text]} face={cue.face} from={cue.from} step={cue.step} to={cue.to} color={cue.color} max={cue.max} extinguish={cue.extinguish} keep={cue.keep} />;
    case 'soft':
      return <SkSoft text={intro[cue.text]} from={cue.from} to={cue.to} step={cue.step} color={white} size={cue.size} y={cue.y} />;
    case 'grow':
      return <SkGrowWord text={intro[cue.text]} face={cue.face} from={cue.from} to={cue.to} color={cue.color} y={cue.y} grow={{ index: letterIndex(intro[cue.text], cue.growLetter, true), ...cue.grow }} />;
    case 'pet':
      return (
        <SkPet
          poses={cue.poses.map((p) => ({ t: p.t, image: poseKey(cue.species, p.pose), flip: p.flip }))}
          size={cue.size}
          track={cue.track}
          breathe={cue.breathe}
          sway={cue.sway}
          landings={cue.landings}
          shadow={cue.shadow}
          glints={cue.glints}
          trail={cue.trail}
          halo={cue.halo}
        />
      );
  }
}

/** La toile du film (à poser dans le `FilmTemplate`). */
export function IntroFilmStage({ faces, images }: { faces: FilmFaces; images: FilmImages }) {
  return (
    <FilmStage faces={faces} images={images}>
      {CUES.map((cue, i) => (
        <Cue key={i} cue={cue} />
      ))}
    </FilmStage>
  );
}
