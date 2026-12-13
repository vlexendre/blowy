/**
 * Objets de verre de « la nuit qui brille » (charte W-Charte, « Les objets sont les icônes ») : verre brillant éclairé
 * de l'intérieur, détourés sur le fond de nuit (alpha tiré de l'écart au fond : l'app n'a que le thème de nuit), WebP
 * carrés de 256 px, objet centré avec une petite marge égale. Ils servent d'icônes d'onglet et d'action ; pas d'icône
 * au trait à côté d'eux. Metro exige des chemins littéraux : chaque `require` est écrit en dur.
 *
 * Sens fixes : maison = Minimoa (accueil), main = Rencontres (bonjour), bulle = Chats, cœur = Moi et lien,
 * bol = nourrir, balle = jouer, lune = coucher, cadenas = Minimoa+, étoile = récompense, flamme = série,
 * trophée = palier, repère = carte ; casquette, lunettes, couronne, casque = garde-robe.
 */
import type { Src } from './pets';

export const VERRES = ['balle', 'bol', 'bulle', 'cadenas', 'casque', 'casquette', 'coeur', 'couronne', 'etoile', 'flamme', 'lune', 'lunettes', 'main', 'maison', 'repere', 'trophee'] as const;
export type VerreName = (typeof VERRES)[number];

const VERRE_IMAGES: Record<VerreName, Src> = {
  balle: require('../../assets/objets-verre/balle.webp'),
  bol: require('../../assets/objets-verre/bol.webp'),
  bulle: require('../../assets/objets-verre/bulle.webp'),
  cadenas: require('../../assets/objets-verre/cadenas.webp'),
  casque: require('../../assets/objets-verre/casque.webp'),
  casquette: require('../../assets/objets-verre/casquette.webp'),
  coeur: require('../../assets/objets-verre/coeur.webp'),
  couronne: require('../../assets/objets-verre/couronne.webp'),
  etoile: require('../../assets/objets-verre/etoile.webp'),
  flamme: require('../../assets/objets-verre/flamme.webp'),
  lune: require('../../assets/objets-verre/lune.webp'),
  lunettes: require('../../assets/objets-verre/lunettes.webp'),
  main: require('../../assets/objets-verre/main.webp'),
  maison: require('../../assets/objets-verre/maison.webp'),
  repere: require('../../assets/objets-verre/repere.webp'),
  trophee: require('../../assets/objets-verre/trophee.webp'),
};

export const verreImage = (name: VerreName): Src => VERRE_IMAGES[name];
