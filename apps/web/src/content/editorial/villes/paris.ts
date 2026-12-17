import type { CityPage } from '../types';

const zones = Array.from({ length: 20 }, (_, i) => `paris-${i + 1}`);

export const paris: CityPage = {
  slug: 'paris',
  name: 'Paris',
  country: 'fr',
  meta: {
    title: 'Se faire des amis à Paris : où rencontrer des gens',
    description: 'Rencontrer des gens à Paris quand on ne connaît personne : ateliers Paris Anim’, associations, jardins partagés, quartiers et voisins qui te ressemblent.',
  },
  h1: 'Se faire des amis à Paris',
  lead: 'Plus de deux millions d’habitants, des terrasses à chaque coin de rue, et pourtant on peut vivre des années sans connaître personne dans son immeuble. Bonne nouvelle : à Paris, tout se joue à l’échelle de l’arrondissement.',
  keywords: [
    'rencontrer des gens à Paris',
    'se faire des amis à Paris',
    'se faire des amis sur Paris',
    'comment rencontrer des gens à Paris',
    'comment se faire des amis à Paris',
    'activités pour rencontrer des gens Paris',
    'où rencontrer des gens à Paris',
  ],
  sections: [
    {
      title: 'Paris, une ville où tout le monde vient d’ailleurs',
      blocks: [
        'Études, premier poste, rupture, mutation : beaucoup de gens que tu croises dans le métro ne sont pas nés ici. Chacun semble avoir sa bande, alors qu’énormément de monde cherche la même chose que toi, en silence.',
        'Le piège parisien, c’est la taille. Tu t’entends bien avec quelqu’un du 15e à une soirée dans le 18e, et vous ne vous revoyez jamais : quarante minutes de ligne 12 pour boire un verre. Les amitiés qui tiennent sont celles qui se voient sans effort : même quartier, même ligne, mêmes habitudes.',
      ],
    },
    {
      title: 'Les quartiers où l’on se parle plus facilement',
      blocks: [
        'Chaque arrondissement a son ambiance, et certains se prêtent mieux que d’autres aux rencontres du quotidien :',
        {
          list: [
            '**Le 11e et le 20e** (Oberkampf, Belleville, Ménilmontant) : des jeunes actifs et des terrasses serrées où l’on discute avec la table d’à côté.',
            '**Le 10e**, autour du canal Saint-Martin : les quais se remplissent dès les premiers beaux jours.',
            '**Le 17e**, côté Batignolles : une ambiance de village, un grand parc, des parents et des chiens qui lancent les conversations.',
            '**Le 13e**, côté Butte-aux-Cailles : des rues pavées, des bars de quartier, des habitués qui se reconnaissent.',
            '**Le 18e**, de Montmartre à la Goutte-d’Or : touristique en haut, très local dès qu’on descend.',
          ],
        },
        'Le meilleur quartier pour te faire des amis reste le tien. Quelqu’un à dix minutes à pied, tu le reverras ; à l’autre bout de Paris, beaucoup moins.',
      ],
    },
    {
      title: 'Où rencontrer des gens à Paris, concrètement',
      blocks: [
        'Les endroits qui marchent le mieux sont ceux où tu reviens chaque semaine, avec les mêmes personnes. La répétition fait plus que le charisme.',
        {
          list: [
            '**Les centres Paris Anim’** : la Ville en compte 49, ouverts à tous (danse, théâtre, musique, sport). Le prix suit ton quotient familial ; on s’inscrit surtout en juin et en septembre, puis toute l’année s’il reste de la place. Un atelier hebdomadaire, c’est le même groupe pendant des mois.',
            '**Les parcs** : les Buttes-Chaumont, la Villette ou le bois de Vincennes accueillent des groupes de course, de foot ou de pique-nique chaque week-end, souvent ouverts à qui se présente.',
            '**Les jardins partagés** : gérés par des associations d’habitants. Pour y entrer, tu contactes l’association du jardin ; ceux qui signent la charte Main verte ouvrent aussi au public.',
            '**Les associations** : chaque arrondissement a une Maison de la vie associative et citoyenne (MVAC), qui renseigne tout Parisien sur les associations du coin et relaie les forums de rentrée. Pratique pour trouver un bénévolat près de chez toi.',
            '**Les cafés-langues** : on y vient pour parler, donc personne ne te trouvera bizarre de lancer la conversation.',
          ],
        },
        'Côté rendez-vous, la Fête des voisins est née à Paris, dans le 17e, en 1999 : fin mai, c’est le prétexte idéal pour enfin parler à ton palier. La Fête de la musique, elle, change la ville en terrasse géante.',
        'Le guide des [clubs et associations où l’on se fait des amis](/guides/associations-activites-rencontrer-du-monde/) t’aide à choisir. Si Paris te pèse, [Lille](/se-faire-des-amis/lille/), [Rouen](/se-faire-des-amis/rouen/), [la vie rennaise](/se-faire-des-amis/rennes/), [Reims](/se-faire-des-amis/reims/), [Le Havre](/se-faire-des-amis/le-havre/), [Le Mans](/se-faire-des-amis/le-mans/), [la vie orléanaise](/se-faire-des-amis/orleans/) ou [Amiens](/se-faire-des-amis/amiens/) ont leurs pages. Et [notre quiz](/quiz/) te dit quel ami tu es.',
      ],
    },
  ],
  minimoa: {
    title: 'Comment Minimoa t’aide à Paris',
    blocks: [
      'À Paris, la distance tue plus d’amitiés que le manque d’atomes crochus. Ton minimoa, un petit compagnon que tu élèves dans l’app, ne te présente que des gens **près de chez toi** dont la vision de la vie va avec la tienne, et te dit pourquoi : trois points communs, une différence à explorer.',
      'Ensuite, rien ne se passe sans ton accord. Tu salues, l’autre accepte, vous vous écrivez. Vous pouvez aussi tenir une habitude ensemble (marcher le matin, courir le long du canal) dans un groupe de 3 à 8 personnes, ou créer un groupe libre pour ton arrondissement.',
      'Ta position n’est jamais affichée en direct : elle est arrondie à environ 300 mètres et décalée. Minimoa est gratuit, sans pub, et réservé aux 18 ans et plus.',
    ],
  },
  quartier: {
    text: 'À Paris, Minimoa ouvre arrondissement par arrondissement : à 50 inscrits, le tien ouvre. Choisis-le, et invite tes voisins pour qu’il ouvre plus vite.',
    zones,
  },
  faq: [
    {
      q: 'Est-ce difficile de se faire des amis à Paris ?',
      a: 'C’est surtout lent au début : la ville est grande et chacun a l’air pressé. Mais beaucoup de Parisiens viennent d’ailleurs et cherchent aussi du monde. Ce qui aide : rester dans ton arrondissement et revoir les mêmes têtes.',
    },
    {
      q: 'Comment rencontrer des gens à Paris quand on ne connaît personne ?',
      a: 'Choisis une activité régulière près de chez toi (un cours, un club de course, du bénévolat) et tiens-la au moins deux mois. Ajoute une sortie ponctuelle par mois, comme un café-langue. Le guide pour [s’installer et se faire des amis après un déménagement](/guides/se-faire-des-amis-nouvelle-ville/) détaille un plan pour les premières semaines.',
    },
    {
      q: 'Quelles activités pour rencontrer des gens à Paris ?',
      a: 'Celles où l’on se revoit : un atelier dans un centre Paris Anim’, un groupe de course dans un parc, une chorale, un jardin partagé ou un bénévolat repéré via la MVAC de ton arrondissement. Les soirées géantes amusent, mais on s’y revoit peu.',
    },
    {
      q: 'Minimoa est-il disponible à Paris ?',
      a: 'Minimoa ouvre arrondissement par arrondissement. Inscris-toi dans le tien sur la page [Ouvre ton quartier](/quartier/) : tu vois combien de personnes sont déjà inscrites, et on te prévient par e-mail dès qu’il ouvre.',
    },
  ],
  near: ['lille', 'rennes', 'nantes'],
  guides: ['se-faire-des-amis-nouvelle-ville', 'se-faire-des-amis-adulte', 'associations-activites-rencontrer-du-monde'],
  image: { src: '/img/m/groupe.webp', width: 700, height: 334, alt: 'Suzie, Nino et Gaston, trois minimoas, qui se tapent dans la main' },
  og: { lines: ['SE FAIRE', 'DES AMIS', 'À PARIS.'], panel: 'accent' },
  updated: '2026-12-17',
};
