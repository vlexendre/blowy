/**
 * Objets réels de la marque (docs/PLANS-MAQUETTE.md §9.16) : vrais objets photoréalistes détourés, fond transparent,
 * recadrés au plus près avec une petite marge égale (l'objet est centré sur sa boîte visible). PNG 320 × 320
 * (`assiette` : 600). Metro exige des chemins littéraux : chaque `require` est écrit en dur.
 *
 * Sens fixes : allumette = série, étoile = « pour toi », pomme / tennis / oreiller / doudou = soins, cotillon = fête,
 * punaise = lieu, cloche = notifications, appareil = photo, cadenas = sécurité, cintre = garde-robe, enveloppe = bonjour,
 * nuage = calme, lune = nuit ; vignettes de plan par type de lieu (verre, café, dé, disco, plan, ticket, croissant,
 * gâteau, casque, tennis) ; Minimoa+ : assiette, ballons, carnet, champagne, clé d'or, cordes, lampe, lunettes, ticket
 * d'or. La navigation reste au trait (SF Symbols).
 */
import type { Src } from './pets';

export const OBJETS = ['allumette', 'appareil', 'assiette', 'ballons', 'bougie', 'bouquet', 'cadeau', 'cadenas', 'cafe', 'calendrier', 'carnet', 'casque', 'champagne', 'cintre', 'cle-or', 'cloche', 'coeur', 'corde-ouverte', 'corde-velours', 'cotillon', 'croissant', 'de', 'disco', 'doudou', 'enveloppe', 'etoile', 'gateau', 'lampe', 'lune', 'lunettes', 'lunettes-vue', 'maison', 'medaille', 'nuage', 'oreiller', 'plan', 'pomme', 'punaise', 'tennis', 'ticket', 'ticket-or', 'trophee', 'verre'] as const;
export type ObjetName = (typeof OBJETS)[number];

const OBJET_IMAGES: Record<ObjetName, Src> = {
  'allumette': require('../../assets/objets/allumette.png'),
  'appareil': require('../../assets/objets/appareil.png'),
  'assiette': require('../../assets/objets/assiette.png'),
  'ballons': require('../../assets/objets/ballons.png'),
  'bougie': require('../../assets/objets/bougie.png'),
  'bouquet': require('../../assets/objets/bouquet.png'),
  'cadeau': require('../../assets/objets/cadeau.png'),
  'cadenas': require('../../assets/objets/cadenas.png'),
  'cafe': require('../../assets/objets/cafe.png'),
  'calendrier': require('../../assets/objets/calendrier.png'),
  'carnet': require('../../assets/objets/carnet.png'),
  'casque': require('../../assets/objets/casque.png'),
  'champagne': require('../../assets/objets/champagne.png'),
  'cintre': require('../../assets/objets/cintre.png'),
  'cle-or': require('../../assets/objets/cle-or.png'),
  'cloche': require('../../assets/objets/cloche.png'),
  'coeur': require('../../assets/objets/coeur.png'),
  'corde-ouverte': require('../../assets/objets/corde-ouverte.png'),
  'corde-velours': require('../../assets/objets/corde-velours.png'),
  'cotillon': require('../../assets/objets/cotillon.png'),
  'croissant': require('../../assets/objets/croissant.png'),
  'de': require('../../assets/objets/de.png'),
  'disco': require('../../assets/objets/disco.png'),
  'doudou': require('../../assets/objets/doudou.png'),
  'enveloppe': require('../../assets/objets/enveloppe.png'),
  'etoile': require('../../assets/objets/etoile.png'),
  'gateau': require('../../assets/objets/gateau.png'),
  'lampe': require('../../assets/objets/lampe.png'),
  'lune': require('../../assets/objets/lune.png'),
  'lunettes': require('../../assets/objets/lunettes.png'),
  'lunettes-vue': require('../../assets/objets/lunettes-vue.png'),
  'maison': require('../../assets/objets/maison.png'),
  'medaille': require('../../assets/objets/medaille.png'),
  'nuage': require('../../assets/objets/nuage.png'),
  'oreiller': require('../../assets/objets/oreiller.png'),
  'plan': require('../../assets/objets/plan.png'),
  'pomme': require('../../assets/objets/pomme.png'),
  'punaise': require('../../assets/objets/punaise.png'),
  'tennis': require('../../assets/objets/tennis.png'),
  'ticket': require('../../assets/objets/ticket.png'),
  'ticket-or': require('../../assets/objets/ticket-or.png'),
  'trophee': require('../../assets/objets/trophee.png'),
  'verre': require('../../assets/objets/verre.png'),
};

export const objetImage = (name: ObjetName): Src => OBJET_IMAGES[name];
