# Direction — Minimoa « Plans »

7 décembre 2026 · pour toute l'équipe · le détail technique est dans `docs/adr/0001-plans.md`, les écrans dans `docs/PLANS-MAQUETTE.md`.

> **À lire d'abord : « Correction du 7/12 : le minimoa au cœur », juste ci-dessous. Elle prévaut sur tout ce qui la contredit dans la suite** (promesse, boucle, tableau « on garde / on supprime », « trois onglets »).

## Correction du 7/12 : le minimoa au cœur (fondateur, 17 h 52 — prévaut)

> « Il ne faut pas perdre l'aspect de la carte principale de base où on peut s'occuper du minimoa, c'est l'aspect principal de l'app. On match les personnes sur leur personnalité et leur façon de faire. On leur pose des questions pour les connaître quotidiennement (les mêmes questions pour tout le monde) et comment ils s'occupent du minimoa. »

La refonte avait fait du minimoa un décor. Il redevient le moteur : **c'est parce qu'on s'occupe de lui et qu'on lui répond chaque jour qu'il sait à quelle table nous mettre.** Les plans, eux, ne bougent pas (éphémères, tablées de 2 à 6, flou qui tombe, sécurité, cinq villes, ton doux).

### La promesse, réécrite

**« Prends soin de ton minimoa. Ce soir, il te met à la bonne table. »** Sous-titre App Store : « Ton minimoa te sort ce soir ». **Validés par le fondateur (7/12).**
« Ton quartier, ce soir, de nouveaux amis. » reste la phrase de l'onglet Quartier et des vidéos de plans.
Règle de tri : un écran qui ne sert ni le minimoa, ni la séance du jour, ni un plan de ce soir ou de ce week-end sort de l'app.

### La boucle en 5 temps

1. **Je m'occupe de lui** — l'onglet Minimoa est l'accueil : sa carte, ses quatre soins (Nourrir, Jouer, Sieste, Câlin).
2. **Il me pose la séance du jour** — 5 questions, 2 minutes, les mêmes pour tout le monde ce jour-là.
3. **Il me connaît** — mes réponses (ma personnalité) et ma façon de m'occuper de lui (ma façon de faire).
4. **Il me place** — à la fin de la séance, il me tend *un* plan de ce soir, et dit pourquoi ; à la confirmation, il raconte l'histoire de la tablée.
5. **Je sors, je reviens** — le lendemain « C’était comment ? », des liens qui restent, un minimoa « Tout content », et 5 nouvelles questions.

### Ce qui revient

- **L'onglet Minimoa, en accueil.** Quatre onglets : **Minimoa · Quartier · Chats · Moi**. L'accueil montre, dans cet ordre : la carte du minimoa et ses soins, la séance du jour, l'aperçu « Ce soir · 5 plans » qui mène au Quartier.
- **Les soins**, tels qu'ils existent (quatre gestes de 44 pt, puce d'humeur, sieste, « Le réveiller »). Jamais obligatoires : aucun soin n'ouvre ni ne ferme une porte. Le minimoa ne boude pas, ne dépérit pas, ne réclame pas par notification.
- **La séance quotidienne de 5 questions, identiques pour tous.** Aujourd'hui le chemin sert à chacun *sa* séance, selon son avancée dans 60 univers. Décision : **une séance du jour commune**, tirée du catalogue existant : 65 univers (6 de départ, 59 écrits depuis novembre), 602 étapes de 5 questions, soit 3 010 questions en 5 langues, déjà en ligne. Chaque jour, tout le monde reçoit la même étape, dans le même ordre, avec son titre (« Recharger les batteries »). **Ordre commun** : on change d'univers chaque jour — la 1re étape de chaque univers, dans l'ordre du catalogue, puis la 2e de chacun, et ainsi de suite. Cela fait **602 jours sans redite** ; ensuite on reprend au début (une nouvelle réponse remplace l'ancienne). On peut passer une question. Intérêt : tout le quartier a répondu aux mêmes questions le même jour, donc les réponses se comparent, et la tablée a déjà un sujet.
- **Le minimoa se choisit à l'inscription** (décision du fondateur) : Nino, Suzie, Gaston ou Pia, et son nom. Juste après l'écran d'accueil, avant les questions : c'est lui qui les pose. L'attribution par l'app est abandonnée.
- **La série, sobre** (décision du fondateur) : une puce « 12 jours d’affilée » sur l'accueil, rien de plus. Règle : un jour compte quand la séance du jour est terminée (un soin seul ne compte pas) ; un jour manqué ne casse rien ; après deux jours manqués de suite, elle repart de 1 à la séance suivante, sans écran ni message. Ni palier fêté, ni gel (donc rien à vendre), ni notification, ni objet. **Elle ne sert jamais au matching** et personne d'autre ne la voit : c'est un repère pour soi, pas un mérite.
- **Les 5 questions de l'inscription restent** (goûts de sortie : verre ou activité, tôt ou tard…) : c'est « ta première séance », elle sert dès le premier soir.

### Ce qui reste supprimé

| Sujet | Décision | Raison |
|---|---|---|
| **Chemin visuel** (les 60 univers, étapes à débloquer) | Supprimé | Il n'a plus de sens quand la séance est la même pour tous ; il montrait une progression à tenir. Une carte « Séance du jour » suffit. |
| Autour de la série : gels, paliers en plein écran, « série en jeu », série d'un lien, objets de série | Supprimés | La série revient seule et sobre (ci-dessus). Tout ce qui en faisait une obligation ou une vente reste dehors. |
| **Niveaux** (du minimoa, d'un lien), évolution, types | Supprimés | Vocabulaire de performance. Reste une phrase : « Nino te connaît un peu / bien / très bien ». |
| **Jauges** (besoins chiffrés, caractère, vision) | Pas à l'écran | L'état du minimoa se lit sur lui et sur sa puce d'humeur ; un soin est disponible ou non (« Il n’a plus faim. »). Zéro barre, zéro chiffre. |
| Séance bonus, question du jour facultative dans Moi | Supprimées | Une seule séance par jour, la même pour tous, au même endroit. |
| Notifications de besoins et de série | Supprimées | Une seule relance quotidienne : « Les 5 questions du jour sont là. » |

Rien n'est masqué (règle 2.5.19) : ce qui est supprimé sort du binaire ; ce qui sert à composer les tablées est écrit dans l'app (« Ce que Nino sait de toi »).

### Le matching, en clair

**Deux familles de signaux, et rien d'autre.**
- **Ta personnalité** : tes 5 goûts de sortie et tes réponses aux séances des 30 derniers jours.
- **Ta façon de faire** : comment tu t'occupes de ton minimoa sur 28 jours — *le rythme* (tous les jours, ou à ton heure), *le geste préféré* (nourrir, jouer, sieste, câlin, ou un peu de tout), *le moment* (matin, journée, soir), *l'attention* (tu devances ses besoins, ou tu réponds quand il réclame).

**La règle.** Entre deux personnes, un score d'affinité de 0 à 100 : 60 points pour la part de réponses identiques aux questions que les deux ont reçues, 40 points pour les traits de soin en commun (10 par trait). Pour chaque plan de ce soir, le minimoa additionne : tes goûts face au plan (type de lieu, heure), ton affinité moyenne avec les personnes déjà assises, la proximité, et l'urgence (un plan à une personne de la confirmation). Le plan le mieux noté est celui qu'il te tend ; les autres restent visibles. Même calcul, même résultat : aucune IA, aucun aléa, tout se teste.

**Ce que la règle ne fait jamais.**
- Elle ne ferme aucune porte : n'importe qui peut rejoindre n'importe quel plan ouvert. Elle range, elle ne trie pas les gens.
- Elle ne récompense pas le soin : deux personnes qui passent « à leur heure » s'accordent autant que deux personnes qui passent tous les jours. Un nouveau venu part d'un score neutre.
- Elle ne déduit rien de sensible : le catalogue refuse santé, religion, politique, orientation ; les heures de soin ne sont gardées que par tranche (matin, journée, soir) ; ni le genre ni l'âge n'entrent dans l'affinité.
- Elle ne répète jamais une réponse : avant la confirmation, seulement un compte (« 4 questions sur 5 ») ; après, seulement ce que deux personnes ont **en commun**. Les traits « à ton heure » et « tu réponds quand il réclame » ne sont jamais dits aux autres.

**Ce que la personne lit.**
- Avant de s'asseoir (« Pourquoi Nino te le montre ») : « À cette table, on a répondu comme toi à 4 questions sur 5 aujourd’hui. » · « Deux personnes de cette table passent voir leur minimoa tous les jours. Comme toi. »
- L'histoire de la tablée (trois phrases au plus, une par famille de faits) : « Camille connaît toutes les adresses. Toi, tu viens d’arriver. » · « Sasha et toi, ce matin : plutôt un dîner à quatre qu’une grosse soirée. » · « Léa et Tom nourrissent leur minimoa avant qu’il ait faim. Des gens prévoyants. »
- Dans Moi, « Ce que Nino sait de toi » : tout ce qui sert au calcul, modifiable, avec « Repartir de zéro ». Et dès la première séance : « Nino s’en sert pour composer tes tablées. Il ne répète jamais tes réponses : il dit seulement ce que vous avez en commun. »

### Moments filmables : le minimoa en est un

Un septième moment, qui passe en tête : **« La séance du jour »**. La créatrice nourrit Nino, il lui pose les 5 questions que toute la ville a reçues ce matin, elle répond à voix haute, il réagit à chaque réponse, puis **il lui tend un plan de ce soir** (« Celui-là, il est pour toi. »). C'est filmable tous les jours, par n'importe qui, sans sortir de chez soi, et les commentaires s'écrivent tout seuls (« j’ai répondu pareil à la 3 »). La première vidéo devient : la séance (10 s), le plan tendu, « J’en suis », le flou tombe, coupe, la porte du bar. Au lot 2, une ligne en fin de séance : « Aujourd’hui à Paris : 51 % veulent tout savoir sur les trains. » (chiffre réel, par ville, affiché à partir de 50 réponses).

### Ce que cela change ailleurs dans ce document

- **Principes** : quatre onglets ; une action principale par écran (sur l'accueil : « Commencer » tant que la séance n'est pas faite, puis « J’en suis »).
- **ADA 2027** : *le compagnon · le lien · la ville* redevient littéral, le compagnon est l'écran d'accueil. Delight and Fun gagne un quatrième moment signé : Nino tend le plan.
- **Indicateurs**, deux lignes en plus, par ville : personnes ayant fait la séance du jour (cible : 50 % des actifs de la semaine) ; part des « J’en suis » partis de la fin de séance (cible : 30 %). Le chiffre qui compte reste les plans ayant eu lieu.
- **Calendrier** : inchangé. Le lot 1 garde l'accueil existant au lieu de le supprimer et y ajoute la séance commune ; l'affinité et les faits de soin dans l'histoire arrivent au lot 2 (détail : ADR, même section).
- **Décisions du fondateur ajoutées (7/12, soir)** : promesse et sous-titre validés ; minimoa choisi à l'inscription (remplace « attribué ») ; série gardée, sobre, hors matching.
- **Rien à écrire** : le catalogue tient 602 jours ; aucune question nouvelle n'est nécessaire avant la sortie.

---

## La promesse (version du matin, remplacée ci-dessus)

**« Ton quartier, ce soir, de nouveaux amis. »** Sous-titre App Store : « Sors ce soir, près de chez toi ».
Un écran qui ne sert pas un plan de ce soir ou de ce week-end sort de l'app.

## Pourquoi on change

- **La récompense arrivait trop tard et trop seule** : cinq questions par jour pour mériter un tête-à-tête écrit avec un inconnu. À six autour d'une table, la pression tombe.
- **On retenait par l'obligation** (série, soins, niveaux), pas par l'envie.
- **Rien n'était filmable.** Une carte couverte de titres absurdes l'est : c'est le moteur de TripBFF.
- **Le démarrage à froid était intenable** : il fallait deux personnes compatibles ; un plan n'en demande que deux tout court.

Ce diagnostic est un raisonnement, pas un chiffre : le dépôt ne contient aucune mesure d'usage. La refonte en pose une dès le premier jour.

## La boucle en 3 temps

1. **Ce soir** — j'ouvre la carte, je lis des titres, je dis « J’en suis » ou je pose un plan en 15 secondes. Mon minimoa fait le tour du quartier.
2. **La tablée** — dès 2 partants c'est confirmé : le flou tombe, le minimoa raconte pourquoi il nous a mis ensemble, un chat s'ouvre jusqu'au lendemain midi.
3. **Le lendemain** — « C’était comment ? ». Deux bonjours mutuels font un lien, qui reste. Tout le reste disparaît.

## Ce qu'on garde, ce qu'on supprime

| On garde | On supprime (de l'app, pas par un drapeau) |
|---|---|
| Le minimoa, sa garde-robe (un objet par plan vécu) | Le chemin des 60 univers, la séance du jour |
| Le flou avant, le net après | Les soins obligatoires, les niveaux, les séries |
| Les liens et leur chat, la personne du jour (en filet de la carte vide) | L'onglet Minimoa, la carte des personnes, « 3 mots » |
| Signaler, bloquer, mode discret, heures calmes | Tout vocabulaire de drague ou de performance |
| Minimoa+ : autres villes, plus de plans posés, plus de présentations | Toute vente de visages ou d'accès à un plan |

L'API garde les anciennes routes tant que d'anciennes versions tournent.

## Six moments filmables

1. **La carte** : on fait défiler les titres (« Soupe à l’oignon à 23 h, c’est non négociable »).
2. **Poser un plan** : 15 secondes, un titre absurde, puis « Nino a parlé à 12 minimoas. 3 ont dit oui. »
3. **Le flou tombe** : « C’EST CONFIRMÉ. », quatre visages apparaissent.
4. **L'histoire de la tablée** : la carte « Nino nous a mis à la même table. Son explication : ».
5. **L'arrivée** : six inconnus se cherchent du regard devant un bar (visages des seules personnes d'accord).
6. **Le lendemain** : « 6 inconnus, 1 table, 0 silence gênant (d’après Nino). »

**Première vidéo à tourner** (25 à 35 s, verticale, une par ville, la première dans la ville la plus dense) : écran filmé, la créatrice lit trois titres à voix haute, choisit le plus absurde, touche « J’en suis », le flou tombe ; coupe ; elle pousse la porte du bar. Titre à l'écran dès la première seconde. Uniquement de vrais plans d'ambassadeurs.

## Principes

- **Ton** : doux, avec de l'esprit. L'absurde vient des titres ; l'interface reste calme. Aucun reproche, aucune vente sur un état vide ou raté.
- **Amitié entre inconnus.** Une rencontre peut devenir autre chose ; l'app n'a ni mode ni mot pour cela.
- **Sécurité visible, jamais menaçante** : photo prise à l'inscription (c'est la photo de profil ; l'app ne prétend reconnaître personne : « C’est dans la boîte. »), lieu public choisi dans une liste, jamais une femme ou une personne non binaire seule face à des hommes, à deux seulement en lieu fermé et fréquenté avant 22 h, « Entre filles », signaler en deux touches. L'app ne dit jamais pourquoi elle attend.
- **Sobriété et vérité** : trois onglets, une action par écran, aucune fonction cachée ; jamais de faux plan, des nombres réels, un chat vraiment effacé.
- **ADA 2027.** L'histoire tient mieux qu'avant : *le compagnon · le lien · la ville*. **Social Impact** : nous dirons combien de tablées ont eu lieu et combien de liens en restent, pas des minutes d'écran. **Delight and Fun** : la tournée, le flou qui tombe, l'histoire de la tablée, trois moments signés. L'inclusivité reste le plancher : aucune règle de tablée ne révèle un genre.

## Cinq villes, cinq amorçages

Lancement simultané à **Paris, Lyon, Marseille, Bordeaux et Lille**. Dans chacune : deux ou trois quartiers d'amorçage contigus, 10 à 15 ambassadeurs réels (Minimoa+ offert), 150 lieux publics validés à la main avant leur arrivée (import OpenStreetMap, puis relecture). **Ta ville est gratuite ; Minimoa+ ouvre les quatre autres.** Le risque est la densité : cinq cartes à remplir au lieu d'une. On le suit ville par ville, et on renforce une ville faible par des ambassadeurs, jamais par de faux plans.

## Indicateurs (pilotage, sans seuil d'arrêt)

Décision du fondateur : on va au bout de la refonte. Ces chiffres se lisent chaque lundi, **par ville**, côté serveur (administration, vue « Plans ») ; ils décident où mettre les ambassadeurs, les créateurs et la relecture.

| Indicateur | Cible par ville, 6 semaines après les ambassadeurs |
|---|---|
| Plans ayant eu lieu (le chiffre qui compte) | 15 par semaine, dont la moitié posés par d'autres que les ambassadeurs |
| Plans confirmés / plans posés | ≥ 50 % |
| Plans ayant eu lieu / plans confirmés | ≥ 70 % |
| Personnes assises une 2e fois dans les 14 jours | ≥ 35 % |
| Bonjours rendus par plan ayant eu lieu | ≥ 1 |
| Sécurité | aucun incident grave ; titres relus dans l'heure le soir |

Un incident grave de sécurité suspend l'ouverture de la ville concernée, quelle que soit la courbe.

## Calendrier

| Date | Jalon |
|---|---|
| 13 déc. | Socle (règles, contrat, base) ; import des lieux des cinq villes lancé |
| 4 janv. | Lot 1 en TestFlight interne : une soirée complète |
| 11 janv. | Ambassadeurs des cinq villes sur TestFlight, 150 lieux validés par ville ; premières vidéos dans la semaine |
| 24 janv. | Lot 2 : tournée, histoire de la tablée, cartes à partager |
| **1er fév.** | **Gel des fonctions** (lot 3 : Minimoa+, les quatre autres villes, 5 langues) |
| 10 fév. | Revue des quotas à 30 jours |
| **1er mars** | **Version candidate** envoyée à Apple |
| 12 avr. | Fin de la finition |

## Décisions prises (fondateur, 7 décembre 2026)

1. **Cinq villes** en même temps ; sa ville gratuite, les autres avec Minimoa+.
2. **Quotas** validés (1 plan posé par semaine en gratuit, 1 par jour avec Minimoa+, 2 rejoints par jour), revus à 30 jours ; Minimoa+ offert aux ambassadeurs.
3. **Photo** de l'inscription = photo de profil, sans comparaison de visages.
4. **Pas de seuil d'arrêt.**
5. **Feuille Minimoa+** : produits inchangés, deux prix (annuel avec essai, mensuel), e-mail aux abonnés avant la sortie.

Reste ouvert : le nom des ambassadeurs et des quartiers d'amorçage de chaque ville, et qui relit les titres chaque soir à partir du 11 janvier.
