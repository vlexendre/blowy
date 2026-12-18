import type { CityPage } from '../types';

export const lyon: CityPage = {
  slug: 'lyon',
  name: 'Lyon',
  country: 'fr',
  meta: {
    title: 'Se faire des amis à Lyon : où rencontrer des gens',
    description: 'Rencontrer des gens à Lyon : marché de la Croix-Rousse, berges du Rhône, MJC, jardins partagés. Et ton minimoa qui te présente du monde près de chez toi.',
  },
  h1: 'Se faire des amis à Lyon',
  lead: 'Lyon a la réputation d’une ville un peu réservée, où les bandes se forment au lycée et ne bougent plus. C’est à moitié vrai. L’autre moitié, ce sont des berges pleines de monde dès qu’il fait beau, et des quartiers où l’on se dit bonjour.',
  keywords: [
    'rencontrer des gens à Lyon',
    'se faire des amis à Lyon',
    'se faire des amis sur Lyon',
    'où rencontrer des gens à Lyon',
    'comment se faire des amis à Lyon',
    'comment rencontrer des gens à Lyon',
  ],
  sections: [
    {
      title: 'Lyon, ville de cercles fermés ?',
      blocks: [
        'Beaucoup de nouveaux Lyonnais racontent la même chose : les collègues sont sympas, mais le vendredi soir, chacun rejoint ses amis d’enfance. Ce n’est pas de la froideur. Les Lyonnais nés ici ont souvent un réseau déjà complet, et n’en cherchent pas activement un autre.',
        'La solution n’est donc pas de forcer la porte de ces groupes, mais de trouver les autres gens qui arrivent : étudiants qui restent après leur diplôme, salariés mutés, couples qui quittent Paris. Ils sont nombreux, et ils cherchent aussi.',
      ],
    },
    {
      title: 'Les quartiers, de la Croix-Rousse à la Guillotière',
      blocks: [
        'Lyon se vit par arrondissement, et chacun a sa façon de rencontrer du monde :',
        {
          list: [
            '**La Croix-Rousse** (1er sur les pentes, 4e sur le plateau) : l’esprit village par excellence. Le marché du boulevard, les petites places et les cafés où l’on devient vite un habitué.',
            '**La Guillotière** (7e) : animée, mélangée, étudiante. On y sort beaucoup, et on y croise toujours quelqu’un.',
            '**La Presqu’île** (1er et 2e) : le centre, entre Rhône et Saône. Pratique pour se retrouver.',
            '**Le Vieux Lyon** (5e) : touristique, mais les pentes de Fourvière se prêtent aux balades à plusieurs.',
            '**Monplaisir, Gerland, Vaise** : plus résidentiels, avec des parcs, des clubs de sport et une vie de quartier discrète mais réelle.',
          ],
        },
      ],
    },
    {
      title: 'Où rencontrer des gens à Lyon',
      blocks: [
        {
          list: [
            '**Le marché de la Croix-Rousse** : sur le boulevard, du mardi au dimanche matin, avec 95 commerçants les mardis, vendredis et week-ends d’après la Ville. Revenir chaque semaine aux mêmes étals, c’est devenir vite un visage connu.',
            '**Les berges du Rhône** : près de 5 kilomètres aménagés rive gauche, du pont Raymond-Poincaré au parc de Gerland, avec des espaces pour le foot, le roller et la pétanque. Les groupes de course du soir y sont nombreux et accueillent les débutants.',
            '**Le parc de la Tête d’Or** : le rendez-vous du week-end, pour courir à plusieurs ou pique-niquer.',
            '**Les jardins partagés** : la Ville en recense une soixantaine, animés en réseau avec l’association Le Passe-jardins. On vient pour les tomates, on reste pour les voisins.',
            '**Les MJC** : du Vieux Lyon à Monplaisir, en passant par Jean-Macé ou la Duchère, elles proposent chorale, théâtre, randonnée ou couture le soir. Un cours par semaine, ce sont les mêmes visages toute l’année.',
            '**Les grands rendez-vous** : la Fête des Lumières autour du 8 décembre et les Nuits de Fourvière l’été, au théâtre antique. De bonnes excuses pour proposer une sortie.',
          ],
        },
        'Ne sous-estime pas les bouchons et les tables partagées : manger côte à côte délie les langues. Pour les plus réservés, notre guide [se faire des amis quand on est timide](/guides/se-faire-des-amis-timide/) propose des façons douces de se lancer.',
        'Lyon est aussi un carrefour. Vers la Suisse ou la Méditerranée, vois comment [se faire des amis à Genève](/se-faire-des-amis/geneve/) ou [rencontrer du monde à Marseille](/se-faire-des-amis/marseille/). À une heure à l’ouest, [se faire des amis à Saint-Étienne](/se-faire-des-amis/saint-etienne/), entre Jacquard et le Pilat ; côté Alpes, [rencontrer du monde à Grenoble, entre Bastille et Saint-Bruno](/se-faire-des-amis/grenoble/). Juste à côté, [Villeurbanne, ses Gratte-Ciel et son grand campus](/se-faire-des-amis/villeurbanne/) a sa page ; plus au nord, [rencontrer du monde à Dijon, entre Halles et canal](/se-faire-des-amis/dijon/) ; au pied des volcans, [comment se faire une bande à Clermont-Ferrand](/se-faire-des-amis/clermont-ferrand/). Pour faire venir Minimoa chez toi, [ouvre ton quartier lyonnais](/quartier/), et [essaie le quiz d’amitié](/quiz/).',
      ],
    },
  ],
  minimoa: {
    title: 'Ce que Minimoa change à Lyon',
    blocks: [
      'Puisque les cercles lyonnais sont souvent déjà pleins, Minimoa te met en relation avec des gens qui, eux, ont de la place. Ton minimoa te présente des personnes de ton arrondissement dont la vision de la vie ressemble à la tienne, et il explique pourquoi il pense que vous allez vous entendre.',
      'Vous vous saluez, vous vous écrivez, puis vous pouvez tenir une habitude ensemble : courir sur les berges trois fois par semaine, lire, se coucher plus tôt. À plusieurs, dans un groupe de 3 à 8, on lâche moins vite. Plus tu sors, plus ton minimoa est en forme, et plus il te présente de monde.',
      'Ta position reste floue (arrondie à environ 300 mètres), personne ne t’écrit sans ton oui, et l’essentiel est gratuit. L’app est réservée aux 18 ans et plus.',
    ],
  },
  quartier: {
    text: 'Minimoa ouvre Lyon arrondissement par arrondissement : à 50 inscrits, ton arrondissement ouvre. Choisis le tien pour voir où il en est.',
    zones: Array.from({ length: 9 }, (_, i) => `lyon-${i + 1}`),
  },
  faq: [
    {
      q: 'Est-ce que les Lyonnais sont difficiles à approcher ?',
      a: 'Ils ont une réputation de réserve, surtout quand ils ont grandi ici et ont déjà leurs amis. Les nouveaux arrivants, eux, sont très ouverts. Cherche-les dans les activités régulières, les clubs et les associations plutôt que dans les bandes déjà formées.',
    },
    {
      q: 'Où rencontrer des gens à Lyon ?',
      a: 'Sur les berges du Rhône et au parc de la Tête d’Or pour le sport en groupe, au marché de la Croix-Rousse pour l’ambiance de quartier, et dans les MJC, les jardins partagés ou les associations de ton arrondissement pour des rencontres qui durent.',
    },
    {
      q: 'Comment se faire des amis à Lyon après ses études ?',
      a: 'Le plus dur est de quitter le rythme de la fac, où l’on voit les mêmes gens tous les jours. Recrée cette répétition : un club, un cours du soir, une habitude tenue à plusieurs. Le guide [se faire des amis à l’âge adulte](/guides/se-faire-des-amis-adulte/) explique pourquoi cette régularité compte autant.',
    },
  ],
  near: ['marseille', 'montpellier', 'strasbourg'],
  guides: ['se-faire-des-amis-timide', 'se-faire-des-amis-adulte', 'associations-activites-rencontrer-du-monde'],
  image: { src: '/img/m/duo_check.webp', width: 700, height: 456, alt: 'Nino et Pia, deux minimoas, qui se font un check' },
  og: { lines: ['SE FAIRE', 'DES AMIS', 'À LYON.'], panel: 'coral' },
  updated: '2026-12-18',
};
