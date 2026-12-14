import { Canvas, type SkImage, type SkTypeface } from '@shopify/react-native-skia';
import { createContext, type ReactNode, useContext } from 'react';
import { StyleSheet } from 'react-native';

import { FilmProvider, useFilm } from '../context';

/** Caractères du film, chargés par l'app (fichiers OFL de `apps/mobile/assets/fonts`). */
export interface FilmFaces {
  /** Titres de la marque : Bricolage Grotesque 800. */
  display: SkTypeface;
  /** Mots géants étroits : Bricolage Grotesque Condensed ExtraBold, corps optique 96. */
  condensed: SkTypeface;
  /** Phrases douces : Open Runde Regular 400, droit. */
  soft: SkTypeface;
}

export type FilmFace = keyof FilmFaces;

/** Images décodées du film (poses des minimoas), par clé. */
export type FilmImages = Readonly<Record<string, SkImage>>;

const AssetsContext = createContext<{ faces: FilmFaces; images: FilmImages } | null>(null);

export function useFilmAssets(): { faces: FilmFaces; images: FilmImages } {
  const assets = useContext(AssetsContext);
  // Hors d'un `FilmStage` : erreur de développement (aucun texte vu par les gens).
  if (!assets) throw new Error('useFilmAssets');
  return assets;
}

export interface FilmStageProps {
  faces: FilmFaces;
  images: FilmImages;
  children: ReactNode;
}

/**
 * Toile Skia plein écran du film : tous les éléments y sont dessinés, calés sur l'horloge du `FilmTemplate` (le
 * contexte est redonné dans la toile, qui a son propre moteur de rendu).
 */
export function FilmStage({ faces, images, children }: FilmStageProps) {
  const frame = useFilm();
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <FilmProvider {...frame}>
        <AssetsContext.Provider value={{ faces, images }}>{children}</AssetsContext.Provider>
      </FilmProvider>
    </Canvas>
  );
}
