import type { GuidePage } from '../types';
import { SOURCES as S } from './sources';

export const quaranteAns: GuidePage = {
  slug: 'se-faire-des-amis-40-ans',
  meta: {
    title: 'Se faire des amis à 40 ans (et après) : le guide',
    description: 'Enfants, travail, séparation : à 40 ans, le cercle d’amis rétrécit souvent. Pourquoi, et comment s’en refaire un, selon ta situation.',
  },
  h1: 'Se faire des amis à 40 ans, et après',
  short: 'Se faire des amis à 40 ans',
  lead: 'Tu regardes ton agenda et tu t’en rends compte : à part la famille et les collègues, tu ne vois presque plus personne. Les amis d’avant sont loin, pris, ou partis avec l’autre moitié d’un couple. C’est un passage très courant autour de 40 ans, et ce n’est pas une fatalité : c’est même un âge où l’on a de bonnes cartes en main pour repartir.',
  keywords: [
    'se faire des amis à 40 ans',
    'se faire des amis après 40 ans',
    'se faire des amis à 50 ans',
    'plus d’amis à 40 ans',
    'se faire des amis quand on a des enfants',
    'se faire des amis après un divorce',
  ],
  sections: [
    {
      title: 'Pourquoi le cercle rétrécit vers 40 ans',
      blocks: [
        `Ce n’est pas une impression. Une méta-analyse de 277 études, portant sur près de 178 000 personnes, montre que le réseau d’amis diminue tout au long de l’âge adulte, alors que le réseau familial reste à peu près stable ([Wrzus et al., 2013](${S.wrzus2013.url})). Les auteurs observent les mêmes effets lors des grands événements de vie : l’arrivée d’un enfant, l’entrée dans un emploi, la perte d’un conjoint. Autrement dit, ce sont surtout les étapes de la vie, plus que l’âge lui-même, qui font le tri.`,
        'Or la quarantaine les cumule souvent : des enfants encore petits ou déjà ados qui remplissent les soirées et les week-ends, un poste plus prenant, parfois une séparation, parfois un déménagement pour une maison plus grande, plus loin du centre. Chacun de ces changements coupe quelques fils, et rien ne les renoue à ta place.',
        `En France, l’étude « Solitudes 2024 » de la Fondation de France le confirme à sa façon : 15 % des 40-59 ans sont en situation d’isolement relationnel, c’est-à-dire sans réseau de sociabilité ou presque, contre 7 % des moins de 25 ans ([Fondation de France, 2025](${S.fdfCp2024.url})). Si tu te reconnais, tu fais partie d’un groupe nombreux, pas d’une exception.`,
      ],
    },
    {
      title: 'Ce que tu as pour toi à 40 ans',
      blocks: [
        'On parle beaucoup de ce qui manque. Pourtant, la quarantaine a de vrais atouts pour se faire de nouveaux amis :',
        {
          list: [
            '**Tu sais ce que tu aimes.** À 20 ans, on suit le groupe. À 40, tu sais si tu préfères une rando, une chorale ou une soirée jeux, et tu choisiras plus vite les bons cadres.',
            '**Tu es souvent installé.** Moins de déménagements, c’est la possibilité de construire des liens qui durent, dans un quartier que tu connais.',
            '**Tu as un réseau qui dort.** Vingt ans de vie, ce sont des dizaines de personnes sympathiques perdues de vue : anciens collègues, voisins, copains de fac. C’est une réserve précieuse.',
            '**Tu as moins peur du ridicule.** Proposer un café à quelqu’un qu’on connaît à peine coûte moins quand on a passé l’âge de vouloir plaire à tout le monde.',
          ],
        },
      ],
    },
    {
      title: 'Selon ta situation',
      blocks: [
        { h3: 'Avec de jeunes enfants' },
        'Le temps libre a fondu, mais les enfants créent des occasions que les autres n’ont pas : la sortie de l’école, le parc du mercredi, le bord du terrain pendant l’entraînement de foot, l’association de parents d’élèves. Tu croises les mêmes adultes chaque semaine, ce qui est exactement la condition dont une amitié a besoin. L’astuce consiste à passer du « bonjour » à un plan qui n’implique pas forcément les enfants : un café pendant le cours de judo, une balade un dimanche matin, un apéro entre parents une fois les petits couchés.',
        { h3: 'Après une séparation' },
        'Une rupture fait souvent perdre une partie des amis : ceux qui étaient surtout ceux du couple, ceux qui n’osent pas choisir. C’est douloureux, mais c’est aussi l’occasion de bâtir un cercle à toi. Si tu as une garde alternée, les semaines sans enfants sont un créneau idéal pour une activité régulière : un club, un cours du soir, une équipe. Préviens aussi les quelques amis qui te restent que tu as envie de sortir : beaucoup attendent un signe pour ne pas déranger.',
        { h3: 'Quand le travail prend toute la place' },
        'Si tes journées sont longues, cherche les liens là où tu es déjà. Le sport à la pause de midi, un déjeuner régulier avec deux collègues d’un autre service, une association liée à ton métier. En télétravail, un espace de coworking près de chez toi une ou deux fois par semaine recrée des visages familiers. Et garde un seul rendez-vous fixe en dehors du travail : une soirée par semaine qui n’appartient qu’à toi.',
        { h3: 'Quand les enfants grandissent, ou partent' },
        `Vers 50 ans, beaucoup retrouvent des soirées et des week-ends libres d’un coup. C’est le bon moment pour essayer ce que tu repoussais : théâtre amateur, chorale, jardin partagé, club de randonnée. Le bénévolat marche particulièrement bien, parce qu’on y retrouve les mêmes personnes autour d’un projet commun ; la plateforme publique [JeVeuxAider.gouv.fr](${S.jeVeuxAider.url}) recense des missions près de chez toi, ponctuelles ou régulières.`,
      ],
    },
    {
      title: 'Réveiller les amitiés qui dorment',
      blocks: [
        `Avant de chercher de nouvelles têtes, regarde derrière toi. Reprendre contact avec quelqu’un qu’on a perdu de vue paraît gênant, mais des expériences menées auprès de milliers de personnes montrent que celui qui reçoit le message l’apprécie bien plus qu’on ne l’imagine ([Liu et al., 2023](${S.liu2023.url})). À 40 ans, tu as l’embarras du choix.`,
        {
          ordered: true,
          list: [
            '**Fais une liste de cinq noms.** Des gens avec qui tu riais facilement, peu importe depuis combien de temps vous ne vous parlez plus.',
            '**Écris un message court et concret.** « J’ai repensé à nos soirées de coloc, tu es toujours à Nantes ? Ça me ferait plaisir de prendre un verre. » Pas besoin de t’excuser pour le silence : il était partagé.',
            '**Propose une date.** Une vague promesse de se revoir « un de ces jours » s’évapore ; un jeudi précis, beaucoup moins.',
          ],
        },
        `Retrouver une amitié ancienne va souvent plus vite que d’en créer une : une partie des heures communes est déjà faite. Pour une amitié nouvelle, compte en revanche des dizaines d’heures passées ensemble avant de te sentir vraiment proche, selon les estimations de [Jeffrey Hall (2018)](${S.hall2018.url}).`,
      ],
    },
    {
      title: 'Où rencontrer des gens de ton âge',
      blocks: [
        'Les soirées étudiantes et les grands événements « afterwork » ne sont plus vraiment faits pour toi, et ce n’est pas grave. Les cadres qui marchent le mieux à 40 ans et plus ont un point commun : on y revient chaque semaine, avec les mêmes personnes.',
        {
          list: [
            '**Les clubs de sport loisir** : course, badminton, volley, marche nordique, natation. Beaucoup ont des créneaux adultes sans compétition.',
            '**Les pratiques en groupe** : chorale, théâtre amateur, atelier d’écriture, cours de danse. Le projet commun (un spectacle, un concert) soude vite.',
            '**La vie de quartier** : comité des fêtes, jardin partagé, conseil de quartier, AMAP. Tu croiseras ensuite ces personnes au marché.',
            '**Le bénévolat**, pour ceux qui préfèrent agir plutôt que discuter de rien.',
          ],
        },
        'Notre guide sur les [associations et activités qui font rencontrer du monde](/guides/associations-activites-rencontrer-du-monde/) t’aide à choisir selon ton caractère. Si tu veux commencer tout près de chez toi, celui sur la façon de [créer des liens avec ses voisins et son quartier](/guides/rencontrer-des-gens-pres-de-chez-soi/) donne des idées concrètes, de l’immeuble au café du coin. Et si tu as aussi changé de ville, par exemple pour t’installer à [Nantes](/se-faire-des-amis/nantes/), à [Bordeaux](/se-faire-des-amis/bordeaux/) ou à [Rennes](/se-faire-des-amis/rennes/), chaque page ville liste des lieux et des rendez-vous réels.',
      ],
    },
    {
      title: 'Les pièges de la quarantaine',
      blocks: [
        {
          list: [
            '**Se dire que c’est trop tard.** Le réseau d’amis bouge à tout âge : il s’en défait, il s’en refait. Ce qui compte, c’est d’offrir aux nouvelles rencontres l’occasion de se répéter.',
            '**Ne compter que sur le couple.** Un partenaire ne remplace pas des amis, et il est plus sain que chacun ait aussi ses propres liens.',
            '**Tout organiser autour des enfants.** Les amitiés de parents sont précieuses, mais elles s’arrêtent parfois avec le changement d’école. Garde au moins une activité qui ne dépend que de toi.',
            '**Attendre d’avoir du temps.** Il n’arrivera pas tout seul. Une heure par semaine, bloquée dans l’agenda comme un rendez-vous, vaut mieux qu’une grande résolution.',
          ],
        },
        'Si tu te sens timide à l’idée de te lancer, notre guide pour [se faire des amis quand on est réservé](/guides/se-faire-des-amis-timide/) propose des petites étapes. Et pour la méthode générale, valable à tout âge, relis [comment se faire des amis une fois adulte](/guides/se-faire-des-amis-adulte/).',
      ],
    },
    {
      title: 'Et une appli, à 40 ans ?',
      blocks: [
        'Les applis pour se faire des amis ne sont pas réservées aux vingtenaires. Elles servent surtout à une chose difficile à 40 ans : trouver, près de chez toi, des gens disponibles et qui cherchent la même chose. Pour comparer les options sans te perdre, lis notre guide pour [trouver la bonne appli pour se faire des amis](/guides/application-pour-se-faire-des-amis/).',
        '[Minimoa](/) en est une parmi d’autres : tu élèves un petit compagnon, et il te présente des gens de ton quartier dont la vision de la vie ressemble à la tienne, en te disant pourquoi. Vous pouvez ensuite tenir une habitude ensemble (une marche, un footing, un café), ce qui recrée la régularité qui manque souvent à cet âge. Le [quiz « Quel minimoa es-tu ? »](/quiz/) prend deux minutes, et si ton quartier n’est pas encore ouvert, tu peux [demander l’ouverture de ton quartier](/quartier/) pour réunir les voisins intéressés.',
      ],
    },
  ],
  faq: [
    {
      q: 'Est-ce normal de ne plus avoir d’amis à 40 ans ?',
      a: 'C’est fréquent. Le réseau d’amis diminue en général au fil de l’âge adulte, surtout avec les enfants, le travail et les séparations. Selon la Fondation de France, 15 % des 40-59 ans sont en situation d’isolement relationnel. Ça ne dit rien de ta valeur, et ça se reconstruit avec une activité régulière et quelques invitations.',
    },
    {
      q: 'Comment se faire des amis à 40 ans quand on a des enfants ?',
      a: 'En profitant des lieux où tu croises déjà les mêmes adultes : école, parc, activités des enfants, association de parents d’élèves. Le déclic vient quand tu proposes un plan entre adultes, même court : un café pendant l’entraînement, une balade le week-end.',
    },
    {
      q: 'Comment refaire sa vie sociale après un divorce ?',
      a: 'En acceptant de perdre une partie des amis du couple et en bâtissant un cercle à toi : une activité hebdomadaire pendant les semaines sans enfants, des messages à d’anciens amis perdus de vue, et un signe clair à ceux qui restent que tu as envie de sortir.',
    },
    {
      q: 'Est-il trop tard pour se faire des amis à 50 ans ?',
      a: 'Non. Beaucoup retrouvent du temps libre vers 50 ans, quand les enfants grandissent. Chorale, randonnée, théâtre amateur ou bénévolat permettent de voir les mêmes personnes chaque semaine, ce qui reste la meilleure façon de créer des amitiés à tout âge.',
    },
  ],
  sources: [S.wrzus2013, S.fdfCp2024, S.liu2023, S.hall2018, S.jeVeuxAider],
  related: ['se-faire-des-amis-adulte', 'associations-activites-rencontrer-du-monde', 'rencontrer-des-gens-pres-de-chez-soi'],
  image: { src: '/img/m/suzie_joie.webp', width: 450, height: 500, alt: 'Suzie, une minimoa rose à antennes pompons, toute joyeuse' },
  og: { lines: ['40 ANS,', 'ET DE', 'NOUVEAUX', 'AMIS.'], panel: 'orange' },
  published: '2026-12-13',
  updated: '2026-12-13',
};
