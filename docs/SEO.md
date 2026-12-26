# SEO de minimoa.app

Audit du 18 novembre 2026. Deux volets : la technique (crawl du sitemap et Lighthouse 12 sur le site en ligne) et les
mots-clés (DataForSEO via treg, Google France, langue française). Données brutes : `/home/claude/work/seo/`
(`audit.json`, `mots-cles-fr.csv`, `serp_*.json`).

## 1. Technique

Conforme : 65 pages du sitemap en 200, un titre et une description par page et par langue, canonique absolue,
`hreflang` des 5 langues + `x-default` sans aucune erreur de réciprocité, sitemap avec alternates, Lighthouse SEO 100,
performance ordinateur 99.

Corrigé (branche `web-seo`) : données structurées (Organization, WebSite, MobileApplication, FAQPage, fil
d'Ariane), bannière d'app Safari, `robots.txt` qui bloquait les aperçus X des liens `/m/` et `/i/`, performance mobile
(74-80, LCP 3,3 s, TBT 450-730 ms), cache des fichiers, accessibilité, descriptions trop longues, titres.

## 2. Mots-clés (France, volumes mensuels Google, novembre 2026)

| Intention | Requêtes | Recherches/mois | Difficulté |
|---|---|---|---|
| « app / appli / site pour se faire des amis » | 61 | 6 500 | très faible (1 à 10, jusqu'à 38 pour « site … gratuit ») |
| « comment se faire des amis » + adulte, timide, nouvelle ville | 281 | 12 500 | quasi nulle, **mais** « comment se faire des amis » seul est surtout le livre de Dale Carnegie |
| Livre de Carnegie (à ignorer) | 85 | 8 800 | — |
| Villes (« se faire des amis à Paris », « rencontrer des gens à Lyon »…) | 115 | 2 850 | 0 à 1 |
| Associations / activités pour rencontrer des gens | 15 | 800 | faible |
| « près de chez soi / autour de moi » | 8 | 480 | 26 |

Villes : Paris 1 350, Lyon 250, Bordeaux 220, Toulouse 200, Nantes 160, Lille 150, Marseille 130, Rennes 130,
Montpellier 110, Nice 80, Strasbourg 70.

Têtes de requêtes : « application pour se faire des amis » (1 000, KD 1), « appli pour se faire des amis » (1 000, KD 3),
« app pour se faire des amis » (1 000), « site pour se faire des amis » (390), « rencontrer des gens près de chez soi »
(390), « association pour rencontrer des gens » (590), « comment rencontrer des gens quand on est seul(e) » (2 × 320).

Qui se classe : uniquement des articles « les meilleures applis pour se faire des amis », Reddit (r/france,
r/SocialParis), Meetup, et une app concurrente (« Random »). Aucune app ne tient la requête avec sa propre page :
la place est libre et la difficulté est faible partout.

## 3. Plan

1. **Page d'accueil** sur « l'app pour se faire des potes près de chez toi » (titres déjà ajustés dans les 5 langues).
2. **Pages par ville** indexables : « Se faire des amis à Paris » … une par grande ville, branchées sur les quartiers
   (compteur d'inscrits, « ouvre ton quartier »), contenu propre à chaque ville. Commencer par les 11 villes ci-dessus.
3. **Guides** (une page chacun, utiles et honnêtes) : se faire des amis à l'âge adulte ; quand on est timide ; dans une
   nouvelle ville ; où rencontrer des gens quand on est seul ; associations et activités pour rencontrer du monde.
4. **Relations presse / listes** : demander l'ajout de Minimoa aux articles « meilleures applis pour se faire des
   amis » qui tiennent la première page (c'est là que les gens cherchent).
5. **Hors France** (Belgique, Suisse, Luxembourg ; anglais, espagnol, portugais, néerlandais) : même étude par marché
   avant d'écrire des pages dans ces langues.

## 4. Autres marchés (DataForSEO, 18 novembre 2026)

Le Luxembourg n'est pas couvert par la base de mots-clés DataForSEO. Les volumes sont des recherches Google par mois ;
plusieurs variantes d'une même requête portent souvent le même chiffre (groupes de synonymes) : les totaux sont des
ordres de grandeur. Détail : `/home/claude/work/seo/mots-cles-marches.csv`.

| Marché | Intention « app pour se faire des amis » | Villes | Lecture |
|---|---|---|---|
| Belgique, français | ~90 (« application pour se faire des amis » 50) | Bruxelles, Liège : 10 à 30 chacune | petit : une page Bruxelles et une page Liège suffisent |
| Suisse, français | ~60 (« app / application pour se faire des amis » 20 chacune, KD 46) | Genève, Lausanne : ~10-30 ; « se faire des amis en Suisse » 20 | petit : pages Genève et Lausanne |
| Belgique, néerlandais | ~70 (« app om vrienden te maken » 70, KD 0) | « vrienden maken in de buurt » 40, Anvers, Gand ~10 | petit ; vaut une page nl « vrienden maken in je buurt » |
| Pays-Bas (hors lancement) | ~210 (« vrienden maken app » 210, KD 4) | Amsterdam 40, Utrecht 30, Rotterdam 20 ; « in de buurt » 90 | à garder pour une ouverture des Pays-Bas |
| Royaume-Uni (hors lancement) | ~1 300 (« app to make friends », KD 15) | — | gros, concurrentiel ; « how to make friends » est surtout le livre |
| Espagne (hors lancement) | ~880 (« app para hacer amigos », KD 0) | — | intéressant le jour où l'Espagne ouvre |
| Brésil (hors lancement) | ~1 000 (« app para fazer amigos », KD 0) | — | idem ; « fazer amigos » est surtout le livre |

Décision proposée : rester centré sur la France (6 500 recherches/mois sur l'intention « app », 2 850 sur les villes) ;
ajouter 5 pages villes francophones hors de France (Bruxelles, Liège, Genève, Lausanne, Luxembourg) et une page en
néerlandais « vrienden maken in je buurt » pour la Flandre ; pas de pages villes ni de guides en anglais, espagnol ou
portugais tant que ces pays ne sont pas ouverts (les landings traduites suffisent).

Fait (18 novembre 2026) : `/se-faire-des-amis/bruxelles/`, `/liege/`, `/geneve/`, `/lausanne/`, `/luxembourg/`
(section « Belgique, Suisse, Luxembourg » du sommaire ; seule Bruxelles a une zone de quartier dans `@blowy/domain`, les
autres renvoient à `/quartier/`) et `/nl/vrienden-maken/` (néerlandais seul, canonique, sans hreflang, lien dans le
pied de page des pages en néerlandais ; texte : `apps/web/src/content/editorial/nl/vrienden-maken.ts`).

## 5. Suivi quotidien

Positions : `docs/seo/positions.csv` (date, requête, position Google France ou vide, URL classée), relevées par la routine
SEO quand `treg` est disponible.

- 19 novembre 2026 : guide `/guides/application-pour-se-faire-des-amis/` (requêtes « application / appli / app / site pour
  se faire des amis », intention « liste » de la première page : comparaison honnête des familles d'applis) ; maillage
  contextuel (chaque ville et chaque guide cité dans le texte d'au moins 3 autres pages, ancres variées, contrôle ajouté à
  `scripts/editorial-check.mts`) ; un seul `h1` sur /quiz/ et /quartier/ (les états cachés passent en `h2`).
- 20 novembre 2026 : guide `/guides/rencontrer-des-gens-pres-de-chez-soi/` (requête « rencontrer des gens près de chez soi »,
  390/mois, et variantes « autour de moi », « ses voisins ») : immeuble, lieux du quartier, bénévolat, outils locaux, passer
  du bonjour au café ; cité dans le texte des guides « seul », « application », « nouvelle ville » et de la page Nantes.
  Santé : 92 URLs en 200, aucune erreur ; Lighthouse mobile / 95-100-100, Lyon 99-100-100. Positions non relevées (`treg`
  absent de l'environnement de la routine).
- 21 novembre 2026 : page ville `/se-faire-des-amis/toulon/` (prochaine grande ville absente par population ; requêtes
  « se faire des amis / rencontrer des gens à Toulon ») : ville de nouveaux arrivants (Marine, hôpital, université),
  Mourillon, Haute-Ville et cours Lafayette, Chalucet, mont Faron, bateaux-bus de la rade, stade Mayol ; sans zone de
  quartier (renvoi à `/quartier/`). Citée dans le texte de Marseille, Nice et du guide « nouvelle ville ». Santé : 93 URLs
  en 200, aucune erreur ; Lighthouse mobile / 99-100-100, Bordeaux 100-100-100. Positions non relevées (`treg` absent).
- 22 novembre 2026 : page ville `/se-faire-des-amis/reims/` (prochaine grande ville absente par population ; requêtes
  « se faire des amis / rencontrer des gens à Reims ») : ville d'étudiants (université, Sciences Po, NEOMA) et de navetteurs
  vers Paris, place Drouet-d'Erlon, halles du Boulingrin, Clairmarais, Saint-Remi, Croix-Rouge et Chemin Vert, coulée
  verte du canal, Flâneries musicales, Stade de Reims ; sans zone de quartier (renvoi à `/quartier/`). Citée dans le texte
  de Paris, Lille et Strasbourg. Santé : 94 URLs en 200, aucune erreur ; Lighthouse mobile / 92-97 (un premier passage à
  79, cache froid, non reproduit), Toulouse 100-100-100. Positions non relevées (`treg` absent).
- 23 novembre 2026 : page ville `/se-faire-des-amis/saint-etienne/` (prochaine grande ville absente par population ;
  requêtes « se faire des amis / rencontrer des gens à Saint-Étienne ») : ville qui se réinvente (mine, Manufacture, design),
  place Jean-Jaurès, Jacquard et son marché, Crêt de Roc, Carnot-Manufacture-Châteaucreux (Cité du design, Le Fil),
  Fauriel et Bellevue, halles Mazerat, Geoffroy-Guichard, Fête du livre, Pilat, SaintéLyon, amicales de quartier ; sans
  zone de quartier (renvoi à `/quartier/`). Citée dans le texte de Lyon, Montpellier et du guide « nouvelle ville ».
  Santé : 95 URLs en 200, aucune erreur (seul « lien cassé » : `/cdn-cgi/l/email-protection`, réécriture d'adresse
  e-mail de Cloudflare dans la FAQ de l'accueil, normal) ; Lighthouse mobile / 95-100-100, Nantes 99-100-100. Positions
  non relevées (`treg` absent).
- 24 novembre 2026 : page ville `/se-faire-des-amis/le-havre/` (prochaine grande ville absente par population ; requêtes
  « se faire des amis / rencontrer des gens au Havre ») : centre Perret (Unesco), Saint-François, Saint-Vincent et la
  plage, ville haute (Sanvic, Bléville, Mont-Gaillard), Docks et Graville ; Halles centrales, Volcan et bibliothèque
  Niemeyer, MuMa, Tetris au fort de Tourneville, jardins suspendus, forêt de Montgeon, HAC, Transat Jacques Vabre, Un Été
  au Havre, campus (université, Sciences Po, ENSM, EM Normandie) ; sans zone de quartier (renvoi à `/quartier/`). Citée
  dans le texte de Paris, Rennes et du guide « nouvelle ville ». Santé : 96 URLs en 200, aucune erreur réelle ;
  Lighthouse mobile / 95-100-100, Lille 99-100-100. Positions non relevées (`treg` absent).
- 25 novembre 2026 : page ville `/se-faire-des-amis/villeurbanne/` (prochaine grande ville absente par population ;
  requêtes « se faire des amis / rencontrer des gens à Villeurbanne ») : ville à part entière à côté de Lyon, campus
  LyonTech-la Doua, Capitale française de la culture 2022, Gratte-Ciel, Charpennes-Tonkin, la Doua et Croix-Luizet,
  Grandclément et Cusset, Saint-Jean et les Buers ; TNP, Transbordeur, Le Zola et son Festival du film court, Rize,
  Les Invites, parc de la Feyssine, ASVEL à l'Astroballe ; sans zone de quartier (renvoi à `/quartier/`). Citée dans le
  texte de Lyon, Saint-Étienne et du guide « nouvelle ville ». Santé : 97 URLs en 200, aucune erreur réelle ; Lighthouse
  mobile / 95-100-100, Lyon 97-100-100. Positions non relevées (`treg` absent).
- 26 novembre 2026 : page ville `/se-faire-des-amis/dijon/` (prochaine grande ville absente par population ; requêtes
  « se faire des amis / rencontrer des gens à Dijon ») : Université Bourgogne Europe, Cité internationale de la
  gastronomie et du vin (mai 2022), centre historique et Halles, Montchapet, Port du Canal, Montmuzard, Fontaine-d'Ouche
  et Grésilles ; La Vapeur, Opéra, Théâtre Dijon-Bourgogne, lac Kir et Dijon Plage, voie verte du canal, combe à la
  Serpent, Foire internationale et gastronomique, JDA ; sans zone de quartier (renvoi à `/quartier/`). Citée dans le
  texte de Lyon, Strasbourg et du guide « nouvelle ville ». Ancres variées sur Genève, Reims, Bruxelles et l'article de
  blog (ancres exactes répétées). Santé : 98 URLs en 200, aucune erreur ; Lighthouse mobile / 91-100-100, Marseille
  97-100-100. **Premier relevé de positions** (treg via MCP, 8 requêtes, 0,048 $) : minimoa.app absent du top 30 sur
  les 8 requêtes (têtes « application / appli / site pour se faire des amis », « près de chez soi », Paris, Lyon,
  Toulouse, Bordeaux). Les résultats DataForSEO renvoient souvent `google.com/goto` dans `domain` : lire le fil d'Ariane.
  Prochaine ville : Angers.
- 27 novembre 2026 : page ville `/se-faire-des-amis/angers/` (prochaine grande ville absente par population ; requêtes
  « se faire des amis / rencontrer des gens à Angers ») : ville de campus (Université d'Angers, UCO), centre et Cité
  (château, Ralliement, rue Saint-Laud), Doutre et place de la Laiterie, Saint-Serge et l'Iceparc, Belle-Beille, lac de
  Maine et étang Saint-Nicolas, Monplaisir, Roseraie, Justices ; marché de la place Leclerc, Le Chabada, Le Quai, Premiers
  Plans, Accroche-Cœurs, La Loire à Vélo, SCO, Ducs d'Angers ; sans zone de quartier (renvoi à `/quartier/`). Citée dans
  le texte de Nantes, Rennes et du guide « nouvelle ville ». Santé : 99 URLs en 200, aucune erreur ; Lighthouse mobile
  / 94-100-100, Rennes 100-100-100. Positions (treg, 8 requêtes, 0,048 $) : **premières entrées dans le top 30** —
  « se faire des amis à marseille » 21e, « rencontrer des gens à lille » 28e ; absent ailleurs (4 têtes, Nantes,
  Rennes). Prochaine ville : Nîmes.
- 28 novembre 2026 : page ville `/se-faire-des-amis/grenoble/` (grande ville absente, oubliée de la file : Grenoble
  passe avant Nîmes par population) : ville universitaire et de recherche (UGA), hypercentre (Grenette, place aux Herbes,
  Halles Sainte-Claire), Saint-Bruno et Berriat, Île Verte et Saint-Laurent, Championnet et Caserne de Bonne, Grands
  Boulevards, Abbaye, Villeneuve ; montagne et covoiturage, Bastille et téléphérique, Belle Électrique, MC2, Cabaret
  Frappé (juillet, Jardin de ville), Street Art Fest Grenoble-Alpes, Brûleurs de Loups à Polesud, GF38, FC Grenoble ;
  sans zone de quartier. Citée dans le texte de Lyon, Saint-Étienne, Genève et du guide « nouvelle ville ». Santé : 100
  URLs en 200 (seul signalement : lien Cloudflare `/cdn-cgi/l/email-protection`, protection d'e-mail, sans effet) ;
  Lighthouse mobile / 95-100-100, Lille 99-100-100. Positions (treg, 3 requêtes, 0,018 $) : **« rencontrer des gens à
  lille » 5e** (28e la veille) ; « se faire des amis à marseille » sorti du top 30 (21e) ; tête « application pour se
  faire des amis » absente. Prochaine ville : Nîmes.
- 29 novembre 2026 : page ville `/se-faire-des-amis/nimes/` (prochaine grande ville absente par population ; requêtes
  « se faire des amis / rencontrer des gens à Nîmes ») : ville du Sud à taille humaine, Unîmes, nouveaux arrivants ;
  Écusson (Arènes, Maison Carrée, place de l'Horloge, place du Marché), Halles, Fontaine et Mont Duplan, Gambetta,
  Richelieu et Jean-Jaurès, Feuchères, Castanet, Pissevin et Valdegour ; Jeudis de Nîmes (juillet-août), Journées
  romaines et Festival de Nîmes aux Arènes, férias de Pentecôte et des Vendanges, Paloma, USAM au Parnasse, AVF de
  Nîmes ; sans zone de quartier. Citée dans le texte de Montpellier, Marseille et du guide « nouvelle ville ». Santé :
  101 URLs en 200, aucune erreur ; Lighthouse mobile / 95-100-100, Marseille 100-100-100. Positions (treg, 5 requêtes,
  0,030 $) : « rencontrer des gens à lille » 5e (stable) ; absent du top 30 sur « application pour se faire des amis »,
  Marseille, Grenoble (page d'hier) et Nîmes (mesure de départ). Prochaine ville : Aix-en-Provence ou Clermont-Ferrand
  (vérifier l'ordre INSEE).
- 30 novembre 2026 : page ville `/se-faire-des-amis/aix-en-provence/` (prochaine grande ville absente par population,
  populations légales INSEE : Aix 149 695 avant Clermont-Ferrand 146 351 ; requêtes « se faire des amis / rencontrer
  des gens à Aix-en-Provence ») : ville étudiante (AMU, Sciences Po Aix) et de passage ; Vieil Aix (marchés Richelme et
  Prêcheurs), cours Mirabeau, Mazarin, Sextius-Mirabeau (Grand Théâtre de Provence, Pavillon Noir, 6MIC), Jas de
  Bouffan et Encagnane, villages (Milles, Luynes, Puyricard, Pont de l'Arc) ; Sainte-Victoire et clubs, Festival de
  Pâques, Rencontres du 9e Art, Festival d'Aix, Cité du Livre, PAUC à l'Aréna du Pays d'Aix, AVF ; sans zone de
  quartier. Citée dans le texte de Marseille, Toulon et Nîmes. Santé : 102 URLs en 200, aucune erreur ; Lighthouse
  mobile / 97-100-100, Toulouse 100-100-100. Positions (treg, 3 requêtes, 0,018 $) : « rencontrer des gens à lille »
  absent du top 30 (5e les 28 et 29/11) ; Toulouse et « appli pour se faire des amis » absents. À surveiller : ce jour,
  DataForSEO renvoie la plupart des URLs masquées (`google.com/goto`), la présence de minimoa.app a été cherchée dans
  les titres et fils d'URL ; recontrôler Lille demain. Prochaine ville : Clermont-Ferrand.
- 1er décembre 2026 : page ville `/se-faire-des-amis/clermont-ferrand/` (prochaine grande ville absente par population ;
  requêtes « se faire des amis / rencontrer des gens à Clermont-Ferrand ») : ville de campus (Université Clermont
  Auvergne) et d'ingénieurs (Michelin) ; Jaude, plateau central et halle Saint-Pierre, Montferrand, Salins et jardin
  Lecoq, Chamalières et Royat, Saint-Jacques, La Gauthière, Croix-de-Neyrat, les Vergnes ; puy de Dôme par le chemin des
  Muletiers, Festival international du court métrage, Coopérative de Mai et sa chorale, Europavox, la Comédie (ancienne
  gare routière, Souto de Moura), ASM à Marcel-Michelin, Clermont Foot à Gabriel-Montpied, AVF de Cournon et Riom ; sans
  zone de quartier. Citée dans le texte de Lyon, Saint-Étienne et du guide « nouvelle ville ». Santé : 103 URLs en 200,
  aucune erreur réelle (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 93-100-100, Nantes
  99-100-100. Positions (treg, 4 requêtes, 0,024 $) : minimoa.app absent du top 30 sur « rencontrer des gens à lille »
  (2e relevé de suite hors top 30, 5e les 28 et 29/11), « application pour se faire des amis », Bordeaux et
  Aix-en-Provence (mesure de départ). Prochaine action : enrichir la page Lille (intention « sorties / rencontres
  amicales » de la première page) si elle reste hors top 30 ; prochaine ville : Le Mans (vérifier l'ordre INSEE).
- 2 décembre 2026 : amélioration de `/se-faire-des-amis/lille/` (hors top 30 pour la 3e mesure de suite sur
  « rencontrer des gens à lille », 5e les 28 et 29/11 ; la première page est faite de groupes de sorties, Meetup et
  sites de rencontres amicales) : nouvelle section « Sorties et rencontres amicales : ce qui marche » (groupes de
  sorties, associations avec la Maison des associations du 72 rue Royale, applis), maisons Folie de Wazemmes et de
  Moulins, Gare Saint Sauveur (lille3000), Village de Noël place Rihour (18/11-30/12/2026) et grande roue ; FAQ sur
  les sorties entre amis ; liens contextuels ajoutés vers les guides « application » et « seul » ; description
  remaniée (« sorties »). Santé : 104 URLs en 200, aucune erreur ; Lighthouse mobile / 93-100-100, Lille 100-100-100.
  Positions (treg, 4 requêtes, 0,018 $) : minimoa.app absent du top 30 sur Lille, « site pour se faire des amis »,
  Clermont-Ferrand et « rencontrer des gens à lyon ». Prochaine ville : Le Mans.
- 3 décembre 2026 : page ville `/se-faire-des-amis/le-mans/` (prochaine grande ville absente par population, INSEE
  2021 : Le Mans 146 249 juste après Clermont-Ferrand ; requêtes « se faire des amis / rencontrer des gens au Mans ») :
  ville de navetteurs (moins d'une heure de Paris), d'étudiants (Le Mans Université) et d'arrivants ; Cité Plantagenêt
  et muraille gallo-romaine, Jacobins (marché mercredi, vendredi, dimanche), centre et République, Pontlieue,
  Université et Espal, Sablons, Bellevue, Maillets ; Nuit des Chimères (projections gratuites l'été), Europajazz
  (depuis 1980, abbaye de l'Épau), l'Oasis, Quinconces-L'Espal, Arche de la Nature (500 ha, accès libre), 24 Heures et
  commissaires bénévoles, MSB à Antarès, Le Mans FC, AVF du Mans ; sans zone de quartier. Citée dans le texte de Paris,
  Angers, Rennes et du guide « nouvelle ville ». Santé : 104 URLs en 200, aucune erreur réelle (lien Cloudflare
  `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 86 puis 96 au second passage, 100, 100 ; Paris
  96-100-100. Positions (treg, 3 requêtes, 0,018 $) : minimoa.app absent du top 30 sur « rencontrer des gens à lille »
  (4e relevé de suite, page enrichie la veille : attendre), Montpellier et « application pour se faire des amis ».
  Prochaine ville : Tours.
- 4 décembre 2026 : page ville `/se-faire-des-amis/tours/` (prochaine grande ville absente par population, INSEE 2021 :
  Tours 137 658 habitants, juste après Le Mans ; requêtes « se faire des amis / rencontrer des gens à Tours ») : ville
  étudiante (Université de Tours, Tanneurs et Grandmont), navetteurs (Saint-Pierre-des-Corps, environ une heure de
  Paris) ; Vieux-Tours (Plumereau, Grand-Marché), Halles (carreau des producteurs mercredi et samedi matin), cathédrale
  et bords de Loire, Prébendes et Velpeau, Deux-Lions et Rives du Cher, Tours Nord, Sanitas, Fontaines ; guinguette de
  Tours sur Loire (mai-septembre, pied du pont Wilson), Aucard de Tours (depuis 1986, juin, plaine de la Gloriette),
  Temps Machine (Joué-lès-Tours), Olympia, Grand Théâtre, CCC OD, Foire à l'ail et au basilic (26 juillet), La Loire à
  Vélo, Tours Volley-Ball à la salle Grenon, AVF de Tours ; sans zone de quartier. Citée dans le texte du Mans, d'Angers
  et du guide « nouvelle ville » (phrases de fin d'Angers et du Mans resserrées pour rester sous 900 mots). Santé : 105
  URLs en 200, aucune erreur ; Lighthouse mobile / 92-100-100, Le Mans 98-100-100. Positions (treg, 4 requêtes,
  0,020 $) : minimoa.app absent du top 30 sur « rencontrer des gens à lille » (5e relevé de suite), Le Mans (mesure de
  départ), « rencontrer des gens près de chez soi » et Nantes. Prochaine ville : Amiens (puis Annecy, Limoges : vérifier
  l'ordre INSEE).
- 5 décembre 2026 : page ville `/se-faire-des-amis/brest/` (Brest, 142 346 habitants selon le classement des populations
  légales, passait devant Tours et avait été oubliée ; requêtes « se faire des amis / rencontrer des gens à Brest »,
  première page Google très clairsemée) : Marine nationale, recherche océanographique, UBO et écoles ; Siam, Saint-Martin,
  Recouvrance et Capucins (téléphérique), Saint-Louis et Jaurès, port de commerce, Bellevue, Lambézellec, Saint-Marc ;
  marché Saint-Louis du dimanche matin, Ateliers des Capucins (halle, médiathèque François-Mitterrand), Jeudis du Port
  (depuis 1991, concerts gratuits l'été), La Carène (SMAC), Le Quartz, Festival européen du film court (novembre),
  Astropolis (30e édition en juillet 2026), Fêtes maritimes (dernière en juillet 2024), GR34, Moulin Blanc, Stade
  Brestois, Brest Bretagne Handball, matinée d'accueil des nouveaux habitants de la Ville ; sans zone de quartier. Citée
  dans le texte de Rennes, de Nantes et du guide « nouvelle ville ». Santé : 106 URLs en 200, aucune erreur (le lien
  `/cdn-cgi/l/email-protection` ajouté par l'obfuscation d'e-mails de Cloudflare répond 404 aux robots : sans effet,
  désactivable dans Cloudflare) ; Lighthouse mobile / 99-100-100, Tours 100-100-100. Positions (treg, 4 requêtes,
  0,014 $) : **première entrée sur une tête** : « appli pour se faire des amis » en 21e position avec le guide
  `/guides/application-pour-se-faire-des-amis/` ; absent du top 30 sur Lille (6e relevé), Tours et Brest (mesure de
  départ). Prochaine ville : Amiens (puis Annecy, Limoges).
- 6 décembre 2026 : page ville `/se-faire-des-amis/amiens/` (prochaine grande ville absente par population, populations
  légales 2021 : Amiens 136 449, juste après Tours ; requêtes « se faire des amis / rencontrer des gens à Amiens ») :
  UPJV et campus de la Citadelle, navetteurs vers Paris ; Saint-Leu, centre et cathédrale, Henriville, Saint-Pierre et
  Saint-Maurice, Saint-Acheul, Citadelle ; marché du samedi place Parmentier et marché sur l'eau (3e dimanche de juin),
  hortillonnages (environ 300 ha, 65 km de canaux, Festival international de jardins depuis 2010), Maison de la Culture,
  Cirque Jules Verne, Lune des Pirates (nouvelle salle à Saint-Leu, rentrée 2026), Rendez-vous de la BD (30e édition,
  juin 2026, Halle Freyssinet), FIFAM (novembre), marché de Noël et Chroma (décembre), Grande Réderie (printemps et
  octobre), salon Agora de la Maam (début septembre), Amiens SC à la Licorne, Gothiques au Coliseum ; sans zone de
  quartier. Citée dans le texte de Lille, Reims, Paris et du guide « nouvelle ville ». **Maillage** : 16 pages villes
  n'avaient aucun lien vers `/quiz/` dans leur texte (seulement le bouton du composant) et 6 aucun lien contextuel vers
  `/quartier/` : une phrase propre à chaque ville, ancres toutes différentes (Paris et Lille resserrées pour rester sous
  900 mots). Santé : 107 URLs en 200, aucune erreur (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse
  mobile / 95-100-100, Brest 100-100-100. Positions (treg, 3 requêtes, 0,011 $) : « appli pour se faire des amis »
  sorti du top 30 (21e la veille : fluctuation à surveiller), absent du top 30 sur Lille (7e relevé) et Toulouse.
  Prochaine ville : Annecy (puis Limoges).
- 7 décembre 2026 : page ville `/se-faire-des-amis/annecy/` (prochaine grande ville absente par population, populations
  légales 2021 de l'Insee : Annecy 131 715, devant Limoges 129 760 ; requêtes « se faire des amis / rencontrer des gens à
  Annecy ») : commune nouvelle de 2017 (six communes), campus d'Annecy-le-Vieux, frontaliers de Genève ; vieille ville,
  Bonlieu et Pâquier, Annecy-le-Vieux, Marquisats, Novel et Teppes, communes déléguées ; marchés (vieille ville mardi,
  vendredi, dimanche ; boulevard Taine le samedi ; Novel le jeudi ; Teppes le dimanche ; brocante le dernier samedi du
  mois), tour du lac (36 km dont 30 aménagés, moitié en voie verte), Marathon du lac, Brise Glace (483 + 120 places,
  6 studios), Bonlieu scène nationale, festival d'animation (21-27 juin 2026, projections gratuites au Pâquier),
  Noctibules, Descente des alpages, marché de Noël (jusqu'au 4 janvier 2027), FC Annecy ; sans zone de quartier. Citée dans
  le texte de Genève, Grenoble et du guide « nouvelle ville ». **JSON-LD** : les pages villes émettent désormais un
  `Article` (titre, description, image, `dateModified`, ville en `about`) en plus de la FAQ et du fil d'Ariane.
  Santé : 108 URLs en 200, aucune erreur ; Lighthouse mobile / 84 au premier passage (pic de TBT), 94-95 sur trois
  mesures suivantes, Amiens 97-100-100. Positions (treg, 4 requêtes, 0,017 $) : absent du top 30 sur « appli pour se
  faire des amis », « application pour se faire des amis », Amiens (mesure de départ) et « rencontrer des gens à lyon ».
  Maillage : 0 page orpheline sur 109 indexables, profondeur ≤ 3. Prochaine ville : Limoges (puis Perpignan, Metz :
  vérifier l'ordre INSEE) ; envisager d'enrichir le guide « application » (21e le 5/12, hors top 30 depuis).
- 8 décembre 2026 : page ville `/se-faire-des-amis/limoges/` (prochaine grande ville absente par population ; Insee,
  population de référence 2023 : Limoges 129 937, Limoges Métropole 207 707 ; requêtes « se faire des amis / rencontrer
  des gens à Limoges ») : centre et République, Boucherie, Cité et jardins de l'Évêché, bords de Vienne, Carnot et
  Marceau, Beaubreuil, Val de l'Aurence, Vigenal ; Halles centrales (1889, du mardi au dimanche dès 7 h, nocturnes le
  2e vendredi du mois de 19 h à 22 h), marché de producteurs place de la Motte (vendredi, samedi), marché Marceau
  (samedi), boucle des ponts Saint-Étienne et Saint-Martial (1 h) et boucle de 9 km, Fête des ponts, Frairie des Petits
  Ventres (3e vendredi d'octobre, 16 octobre 2026), Zébrures (23 septembre-3 octobre 2026), marché de Noël (27 novembre-
  27 décembre 2026), Limoges CSP ; sans zone de quartier. Citée dans le texte de Clermont-Ferrand, Bordeaux et du guide
  « nouvelle ville ». Santé : 109 URLs en 200, aucune erreur ; Lighthouse mobile / 95-100-100, Annecy 100-100-100.
  Positions (treg, 5 requêtes, 0,018 $) : **« application pour se faire des amis » 6e** (guide « application » ; hors
  top 30 la veille), absent du top 30 sur « appli pour se faire des amis », « site pour se faire des amis », Annecy
  (mesure de départ) et « rencontrer des gens à marseille ». Maillage : 0 page orpheline sur 110 indexables,
  profondeur ≤ 3. Prochaine ville : Perpignan ou Metz (vérifier l'ordre avec la population de référence 2023) ;
  surveiller la tenue du guide « application » en première page.
- 9 décembre 2026 : page ville `/se-faire-des-amis/metz/` (prochaine grande ville absente par population ; Insee,
  population de référence 2023 : Metz 122 572, devant Perpignan 121 616 ; requêtes « se faire des amis / rencontrer des
  gens à Metz ») : Ancienne Ville, Nouvelle Ville, Les Îles, Outre-Seille, Sablon-Queuleu-Plantières, Borny-Grigy-
  Technopôle ; Marché couvert (ancien palais épiscopal, marché depuis 1833, du mardi au samedi de 7 h à 17 h 30), plan
  d'eau et berges, Cité musicale-Metz (Arsenal, BAM, Trinitaires), Constellations (25 juin-5 septembre 2026), Fêtes de la
  Mirabelle (21-30 août 2026), marchés de Noël (20 novembre-30 décembre 2026, cinq places), FC Metz, Metz Handball,
  frontaliers ; sans zone de quartier. Citée dans le texte de Strasbourg, Reims, Luxembourg et du guide « nouvelle
  ville ». Santé : 110 URLs en 200, aucune erreur ; Lighthouse mobile / 94-100-100, Limoges 99-100-100. Positions (treg,
  5 requêtes, 0,020 $) : absent du top 30 sur « application pour se faire des amis » (6e la veille), « appli pour se
  faire des amis », Paris, Limoges (mesure de départ) et « rencontrer des gens à bordeaux ». Les URL des résultats
  DataForSEO sont désormais masquées (`google.com/goto`) : contrôle fait sur le fil d'Ariane et le titre. Maillage :
  0 page orpheline sur 111 indexables, profondeur ≤ 3. Prochaine action : enrichir le guide « application » (première
  page instable) ; prochaine ville : Perpignan.
- 10 décembre 2026 : **guide `/guides/application-pour-se-faire-des-amis/` enrichi** (tête de requête, 6e le 8/12 puis hors
  top 30) : section « Des applis plus ciblées : entre femmes, entre jeunes parents » (Zanmie, Peanut ; pistes de la
  SERP « appli pour se faire des amis filles »), question de FAQ « appli pour se faire des amies entre filles », deux
  sources, `updated` au 10/12 (1 744 mots). **Maillage** : c'était le guide le moins lié (6 pages, 4 ancres) alors qu'il
  vise les requêtes les plus cherchées ; liens contextuels ajoutés depuis Bordeaux, Toulouse, Marseille et les guides
  « nouvelle ville » et « associations » (11 pages, 9 ancres). Santé : 111 URLs en 200, aucune erreur (lien Cloudflare
  `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 92-100-100, Metz 99-100-100. Positions (treg, 4 requêtes,
  0,017 $) : absent du top 30 sur « application pour se faire des amis », « appli pour se faire des amis », Metz
  (mesure de départ) et « rencontrer des gens près de chez soi ». Maillage : 0 page orpheline sur 111 indexables,
  profondeur ≤ 3. Prochaine ville : Perpignan.
- 11 décembre 2026 : page ville `/se-faire-des-amis/perpignan/` (prochaine grande ville absente par population ; Insee,
  population de référence 2023 : 121 616 ; requêtes « se faire des amis / rencontrer des gens à Perpignan ») : centre ancien
  (Castillet, Loge, République), Saint-Jean et Saint-Mathieu, Platanes et quais de la Basse, Moulin-à-Vent et l'UPVD, Le
  Vernet, Saint-Assiscle et Saint-Martin ; marchés Cassanyes (tous les jours, 8 h-13 h) et République (mardi-dimanche),
  ballades de sardanes du lundi soir (6 juillet-7 septembre 2026, Loge puis Gambetta, initiation gratuite), Saint-Jean et
  flamme du Canigó (23 juin), Visa pour l'Image (38e édition, 29 août-13 septembre 2026, expositions gratuites aux Minimes),
  Archipel, El Médiator, USAP et Dragons Catalans, marché de Noël (27 novembre 2026-3 janvier 2027, quai Vauban) ; FAQ (3,
  dont le catalan) ; sans zone de quartier. Citée dans le texte de Montpellier, Nîmes, Toulouse et du guide « nouvelle
  ville ». Santé : 111 URLs en 200, aucune erreur (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile
  / 95-100-100, Metz 97-100-100. Positions (treg, 5 requêtes, 0,021 $) : absent du top 30 sur « application / appli /
  site pour se faire des amis », Nantes et « rencontrer des gens à toulouse ». Maillage : 0 page orpheline sur 112
  indexables, profondeur ≤ 3. Prochaine ville : Besançon (vérifier l'ordre Insee) ; envisager ensuite un guide sur
  une requête du CSV encore non couverte.
- 12 décembre 2026 : page ville `/se-faire-des-amis/besancon/` (Insee, population de référence 2023 : Besançon 118 489,
  juste derrière Boulogne-Billancourt 119 019, laissée à la page Paris car proche banlieue ; requêtes « se faire des amis /
  rencontrer des gens à Besançon ») : Université Marie et Louis Pasteur (nom pris en 2025) et CLA, frontaliers ; Boucle,
  Battant, Chaprais, Bregille, Planoise, la Bouloie et Montrapon ; halles Beaux-Arts (du mardi au dimanche matin) et marchés
  de plein air, Chamars et EuroVelo 6, Citadelle (Unesco 2008, plus de 100 m au-dessus de la vieille ville), La Rodia et
  Détonation (13e édition, 25-26 septembre 2026), Festival international de musique et concours de jeunes chefs (8 concerts
  gratuits en 2025), marché de Noël (27 novembre-24 décembre 2026, place Granvelle), AVF ; sans zone de quartier. Citée dans
  le texte de Dijon, Strasbourg, Lausanne et du guide « nouvelle ville » ; virgules manquantes corrigées dans les liens de
  Nîmes et Toulouse (ajout de Perpignan la veille). Santé : 112 URLs en 200, aucune erreur (lien Cloudflare
  `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 98-100-100 (73 lors d'une mesure faite pendant un build local,
  non retenue), Perpignan 95-100-100. Positions (treg, 4 requêtes, 0,017 $) : absent du top 30 sur « application / appli
  pour se faire des amis », Perpignan (2e mesure) et « rencontrer des gens à rennes ». Maillage : 0 page orpheline sur 113
  indexables, profondeur ≤ 3. Prochaine action : un guide sur une requête du CSV encore non couverte (la file des villes
  ralentit : Orléans 116 357, Rouen, Caen ensuite).
- 13 décembre 2026 : **guide `/guides/se-faire-des-amis-40-ans/`** (requête non couverte : « se faire des amis à 40 ans »,
  110 recherches/mois, KD 9, et « à 30 ans » 40/mois, volumes SE Ranking via treg ; variantes « après 40 ans », « à 50 ans »,
  « après un divorce », « quand on a des enfants ») : pourquoi le cercle rétrécit (méta-analyse Wrzus et al. 2013, 277 études ;
  Fondation de France « Solitudes 2024 » : 15 % des 40-59 ans en isolement relationnel contre 7 % des moins de 25 ans),
  atouts de la quarantaine, quatre situations (jeunes enfants, séparation, travail prenant, enfants qui partent), amitiés
  dormantes (Liu et al. 2023, Hall 2018), lieux, pièges, applis et Minimoa ; FAQ (4) ; 1 653 mots. Distinct du guide
  « adulte » (méthode générale, trentaine). Cité dans le texte des guides « adulte », « seul » et « associations » (3 ancres
  différentes) ; pointe vers 5 guides, Nantes, Bordeaux, Rennes, /quiz/ et /quartier/. Santé : 113 URLs en 200, aucune
  erreur (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 95-100-100, Besançon 97-100-100.
  Positions (treg, 4 requêtes, 0,017 $ ; volumes 0,016 $) : absent du top 30 sur « application / appli pour se faire des
  amis », Besançon (mesure de départ) et « rencontrer des gens à strasbourg ». Maillage : 0 page orpheline sur 113
  indexables, profondeur ≤ 3. Prochaine ville : Orléans.
- 14 décembre 2026 : page ville `/se-faire-des-amis/orleans/` (prochaine grande ville absente par population ; Insee,
  population de référence 2023 : 116 357 ; requêtes « se faire des amis / rencontrer des gens à Orléans ») : Université
  d'Orléans (20 213 étudiants en janvier 2026, campus de La Source), navetteurs vers Paris ; centre ancien (Martroi,
  Sainte-Croix, Carmes), Bourgogne, Dunois, Saint-Marceau, Madeleine-Argonne-Blossières, La Source ; guinguettes des quais
  (Le Ponton, L'Annexe, La Capitainerie, guide 2026 de la Métropole), marchés du quai du Roi (samedi matin) et nocturne du
  Martroi (vendredi 16 h-22 h), Loire à Vélo et île Charlemagne, L'Astrolabe (SMAC, association Antirouille), Théâtre
  d'Orléans, fêtes de Jeanne d'Arc (597e édition, 29 avril-10 mai 2026, PCI de France depuis 2018, set électro le 7 mai),
  Festival de Loire (13e édition en 2027, plus de 220 bateaux, près de 500 000 visiteurs), marché de Noël (27 novembre-
  27 décembre 2026), Orléans Loiret Basket à CO'Met ; FAQ (3) ; sans zone de quartier. Les Halles Châtelet, en halle
  provisoire avant restructuration, ne sont pas citées. Citée dans le texte de Tours, du Mans, de Paris et du guide
  « nouvelle ville » (Tours et Le Mans resserrés pour rester sous 900 mots). Santé : 114 URLs en 200, aucune erreur (lien
  Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 91-100-100, Besançon 96-100-100. Positions (treg,
  4 requêtes, 0,017 $) : absent du top 30 sur « application / appli pour se faire des amis », « rencontrer des gens à
  montpellier » et « se faire des amis à lille ». Prochaine ville : Rouen (puis Caen : vérifier l'ordre Insee).
- 15 décembre 2026 : page ville `/se-faire-des-amis/rouen/` (prochaine grande ville absente par population ; Insee,
  population de référence 2023 : 117 662, devant Orléans ; requêtes « se faire des amis / rencontrer des gens à Rouen ») :
  Université de Rouen Normandie (30 419 étudiants au 15 janvier 2025 : Mont-Saint-Aignan, Martainville, Pasteur,
  Madrillet) ; Vieux-Marché et Gros-Horloge, Saint-Maclou et Martainville, Saint-Marc et Croix de Pierre, Saint-Sever et
  rive gauche ; marchés Saint-Marc (vendredi-dimanche), Vieux-Marché (mardi-dimanche), Emmurées (mardi, jeudi, samedi),
  quais rive droite, le 106, Cathédrale de lumière (gratuite, 29 mai-26 septembre 2026), Dragons de Rouen à l'île
  Lacroix, côte Sainte-Catherine, marché de Noël (25 novembre-27 décembre 2026, 47 chalets place de la Cathédrale),
  Armada (17-27 juin 2027) ; FAQ (3) ; 880 mots, similarité max 23,6 % (Besançon). Citée dans le texte du Havre (qui la
  met en ville proche), d'Amiens, de Paris et du guide « nouvelle ville ». Coquille d'Orléans corrigée. Santé : 115 URLs
  en 200, aucune erreur (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 93-100-100, Orléans
  99-100-100. Positions (treg, 3 requêtes, 0,013 $) : absent du top 30 sur « application pour se faire des amis »,
  Orléans et Rouen (mesures de départ). Maillage : 0 page orpheline sur 116 indexables, profondeur ≤ 3. Prochaine
  ville : Caen (vérifier l'ordre Insee avec Mulhouse et Nancy).
- 16 décembre 2026 : page ville `/se-faire-des-amis/caen/` (prochaine grande ville absente par population ; Insee,
  population de référence 2023 : 109 400, devant Mulhouse 104 978 et Nancy 103 671 ; Montreuil et Argenteuil laissées à
  la page Paris, Saint-Paul de La Réunion hors périmètre ; requêtes « se faire des amis / rencontrer des gens à Caen ») :
  université de Caen Normandie (32 838 étudiants en 2024-2025, plaquette chiffres Unicaen) ; Vaugueux et château,
  Saint-Pierre et rue Écuyère, port et bassin Saint-Pierre, Presqu'île, rive droite et Vaucelles ; marché Saint-Pierre
  du dimanche (place Courtonne, quai Vendeuvre) et Saint-Sauveur du vendredi (règlement des marchés 2026), bibliothèque
  Alexis-de-Tocqueville (2017, entrée libre), Cargö et NDK (ex-Nördik Impakt, 7-11 octobre 2026), voie verte du canal
  jusqu'à Ouistreham, Prairie et Colline aux Oiseaux, Stade Malherbe, Drakkars, Au Fil de l'Orne (paddles, canoës),
  Beauregard (19e édition, 30 juin-4 juillet 2027), marché de Noël (place de la République, jusqu'au 29 décembre
  2026) ; FAQ (3). Citée dans le texte de Rouen, du Havre (qui la mettent en ville proche), de Rennes et du guide
  « nouvelle ville » ; Le Havre resserré pour rester sous 900 mots. Santé : 116 URLs en 200, aucune erreur ;
  Lighthouse mobile / 94-100-100, Rouen 100-100-100. Positions (treg, 4 requêtes, 0,017 $) : absent du top 30 sur
  « application pour se faire des amis », Rouen (2e mesure), « rencontrer des gens à bordeaux » et « se faire des amis
  à paris ». Maillage : 0 page orpheline sur 117 indexables, profondeur ≤ 3. Prochaine action : après 30 pages villes
  sans aucun classement, enrichir une page existante à fort volume (Paris ou le guide « application ») plutôt
  qu'ajouter Mulhouse ; vérifier l'indexation dans Search Console.
- 17 décembre 2026 : **amélioration de `/se-faire-des-amis/paris/`** (plus gros volume ville, 1 350/mois ; jamais dans
  le top 30 ; la première page de « rencontrer des gens à paris » est faible : sites de célibataires, forums, Meetup, et
  dès la 10e place des résultats hors sujet) : liste « où rencontrer des gens » refaite avec des repères vérifiés sur
  paris.fr — 49 centres Paris Anim' ouverts à tous (tarif au quotient familial, inscriptions surtout en juin et septembre,
  puis toute l'année selon les places), jardins partagés (adhésion par l'association du jardin, ouverture au public pour
  les signataires de la charte Main verte), Maisons de la vie associative et citoyenne (MVAC) pour trouver une
  association ou un bénévolat ; Fête des voisins née dans le 17e en 1999 (fin mai) ; FAQ « activités » réécrite ;
  description remaniée, `updated` au 17/12 ; 897 mots (texte resserré ailleurs pour rester sous 900). Santé : 117 URLs
  en 200, aucune erreur (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 89-100-100, Caen
  97-100-100. Positions (treg, 5 requêtes, 0,018 $) : absent du top 30 sur « application / appli pour se faire des
  amis », Caen (mesure de départ), « rencontrer des gens à paris » et Nice. Maillage : 0 page orpheline sur 117 URLs du
  sitemap, profondeur ≤ 3. Prochaine action : enrichir le guide « application » (6e le 8/12, hors top 30 depuis) ou
  Lyon (2e volume ville) ; décision du propriétaire : vérifier l'indexation dans Search Console.
- 18 décembre 2026 : **amélioration de `/se-faire-des-amis/lyon/`** (2e volume ville, 250/mois ; absent du top 30 ; la
  première page de « se faire des amis à lyon » est faible : blogs de drague, Meetup, Reddit, groupes Facebook, puis dès la
  12e place des résultats hors sujet) : liste « où rencontrer des gens » refaite avec des repères vérifiés sur lyon.fr —
  marché de la Croix-Rousse (boulevard, mardi-dimanche matin, 95 commerçants mardi, vendredi et week-end), berges du
  Rhône (près de 5 km rive gauche, du pont Raymond-Poincaré au parc de Gerland), une soixantaine de jardins partagés
  (réseau Le Passe-jardins), MJC (Vieux Lyon, Jean-Macé, Monplaisir, Duchère…), Fête des Lumières et Nuits de
  Fourvière ; FAQ « où rencontrer » et description remaniées, paragraphe des villes proches resserré (mêmes liens),
  `updated` au 18/12 ; 898 mots. Santé : 117 URLs en 200, aucune erreur (lien Cloudflare `/cdn-cgi/l/email-protection`
  seul) ; Lighthouse mobile / 95-100-100, Paris 99-100-100. Positions (treg, 4 requêtes, 0,015 $) : absent du top 30
  sur « application pour se faire des amis », « se faire des amis à lyon », « rencontrer des gens à toulouse » et
  « rencontrer des gens près de chez soi ». Maillage : 0 page orpheline sur 117 indexables, profondeur ≤ 3. Prochaine
  action : enrichir le guide « application » (6e le 8/12, hors top 30 depuis) ; décision du propriétaire : vérifier
  l'indexation dans Search Console.
- 19 décembre 2026 : **amélioration de `/guides/application-pour-se-faire-des-amis/`** (requête de tête, ~6 500/mois ;
  6e le 8/12, hors top 30 depuis ; filtres Google sur la requête : « Fille », « Étranger », « Proximité », « Jeux » ;
  premiers résultats : knockk, Reddit, franceinfo, xder, Quora, comparatifs) : section « applis ciblées » étendue aux
  expatriés (InterNations, communautés dans quelque 420 villes, adhésion requise, fiche App Store vérifiée), conseil
  contre l'arnaque aux sentiments (Service-public.fr F34124, vérifié le 10 novembre 2026), FAQ « quel site pour se
  faire des amis, sans appli ? » (intention « site »), texte resserré ailleurs ; 1 796 mots, `updated` au 19/12. Santé :
  117 URLs en 200, aucune erreur (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile /
  95-100-100, Lyon 100-100-100. Positions (treg, 4 requêtes, 0,014 $) : absent du top 30 sur « application / site
  pour se faire des amis », Marseille et « rencontrer des gens à nantes » (SERP de 19 résultats seulement, dont des
  pages hors sujet dès la 10e place). Maillage : 0 page orpheline sur 117 indexables, profondeur ≤ 3. Prochaine
  action : enrichir Marseille (3e volume ville, première page faible) ; décision du propriétaire : vérifier
  l'indexation dans Search Console.
- 20 décembre 2026 : **amélioration de `/se-faire-des-amis/marseille/`** (3e volume ville ; absent du top 30 ; la
  première page de « rencontrer des gens à marseille » est faible : sites de rencontre locaux, Meetup, groupes Facebook,
  Reddit, puis dès la 12e place des résultats hors sujet — tribunal, opéra, ZFE) : liste « où rencontrer des gens »
  refaite avec des repères vérifiés — marché de Noailles (lundi-samedi, 8 h-19 h, office de tourisme), Parc national des
  Calanques (créé le 18 avril 2012, calanques-parcnational.fr), près de 90 jardins collectifs (marseille.fr), CIQ
  (singularité marseillaise, premiers en 1886, Made in Marseille), forums des associations par secteur en septembre 2026
  à la place de Vivacité (Fréquence Sud, marseille.fr) ; villes proches de la fiche : Aix-en-Provence, Toulon, Nice (au
  lieu de Montpellier, Nice, Lyon) ; FAQ « où rencontrer » et description remaniées, `updated` au 20/12 ; 900 mots,
  0 % de phrases communes avec les autres villes. Santé : 117 URLs en 200, aucune erreur (lien Cloudflare
  `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 95-100-100, Marseille 99-100-100. Positions (treg,
  4 requêtes, 0,017 $) : absent du top 30 sur « application / appli pour se faire des amis », « rencontrer des gens à
  marseille » et « se faire des amis à toulouse ». Maillage : 0 page orpheline sur 117 indexables, profondeur ≤ 3.
  Prochaine action : enrichir Toulouse (4e volume ville, première page faible : forums, blogs de rencontre) ; décision
  du propriétaire : vérifier l'indexation dans Search Console.
- 21 décembre 2026 : **amélioration de `/se-faire-des-amis/toulouse/`** (4e volume ville ; absent du top 30 ; première
  page de « se faire des amis à toulouse » faible : coupdunsoir, Meetup, mingle, Pages jaunes, groupes Facebook, forum
  aufeminin, sites de rencontre, puis dès la 12e place des résultats hors sujet — académie, CHU, université) : liste « où
  rencontrer des gens » refaite avec des repères vérifiés — marchés Saint-Aubin (dimanche 7 h-14 h), Carmes, Victor-Hugo
  et Saint-Cyprien (mardi-dimanche matin, toulouse-tourisme.com), canal du Midi (Unesco depuis 1996), Rio Loco sur la
  prairie des Filtres (10-14 juin 2026, office de tourisme), jardins partagés (jeu de données de la Mairie sur
  data.gouv.fr), forums des associations par quartier début septembre (Saint-Simon, Bagatelle, agenda Toulouse
  Métropole) ; FAQ « sur Toulouse quand on vient d'arriver » ajoutée, description remaniée, `updated` au 21/12 ; 888 mots,
  similarité max du site inchangée (Besançon / Rouen 23,6 %). Santé : 117 URLs en 200, aucune erreur (lien Cloudflare
  `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 90-100-100, Toulouse 98-100-100. Positions (treg,
  4 requêtes, 0,017 $) : **8e sur « application pour se faire des amis »** (guide « application ») ; absent du top 30
  sur Toulouse, « rencontrer des gens à bordeaux » et « comment se faire des amis à 40 ans ». Attention : DataForSEO
  renvoie désormais `domain: google.com` et des URL `google.com/goto?…` pour tous les résultats ; la vraie adresse
  n'est plus que dans `breadcrumb` (et `title`). Les relevés « absent » des jours précédents fondés sur `domain`/`url`
  sont donc douteux (le guide « application » était sans doute classé). Maillage : 0 page orpheline sur 117
  indexables, profondeur ≤ 3. Prochaine action : enrichir Bordeaux (2e-3e volume ville, première page faite de sites de
  rencontre) ; décision du propriétaire : vérifier l'indexation dans Search Console.
- 22 décembre 2026 : **amélioration de `/se-faire-des-amis/bordeaux/`** (2e-3e volume ville ; absent du top 30 ;
  première page de « se faire des amis à bordeaux » faite de forums — Doctissimo, Yabiladi, dailyfriends, Reddit —,
  d'un domaine à vendre, de sites de rencontre et de Meetic) : liste « où rencontrer des gens » refaite avec des repères
  vérifiés sur bordeaux.fr — Port de la Lune à l'Unesco (28 juin 2007), marchés des Capucins (mardi-vendredi 6 h-13 h,
  week-end jusqu'à 14 h), des quais aux Chartrons (dimanche 7 h-14 h) et royal Saint-Michel (samedi, place Canteloup),
  Darwin dans l'ancienne caserne Niel depuis 2014, 39 jardins partagés et familiaux recensés par la Ville, Rentrée des
  assos (septembre, place Pey-Berland, plus de 200 associations, 15 villages) ; Bordeaux Fête le Vin écarté (dates 2026
  non confirmées) ; FAQ « le week-end » ajoutée, description remaniée, `updated` au 22/12 ; 899 mots, similarité max
  du site inchangée (Besançon / Rouen 23,6 %). Santé : 117 URLs en 200, aucune erreur (lien Cloudflare
  `/cdn-cgi/l/email-protection` seul) ; Lighthouse mobile / 94-100-100, Bordeaux 99-100-100. Positions (treg MCP,
  5 requêtes, 0,017 $, lecture de `breadcrumb`) : absent du top 30 sur Bordeaux, « application » (8e hier : à
  confirmer, SERP volatile), « site pour se faire des amis », « rencontrer des gens à lille », « se faire des amis à
  nantes ». Maillage : 0 page orpheline sur 117 indexables, ≥ 3 liens contextuels partout, profondeur ≤ 3. Prochaine
  action : enrichir Nantes (première page faite de forums et d'Ur My Type) ; décision du propriétaire : vérifier
  l'indexation dans Search Console.
- 23 décembre 2026 : **amélioration de `/se-faire-des-amis/nantes/`** (5e volume ville ; absent du top 30 ; première
  page de « se faire des amis à nantes » faite d'Ur My Type, de groupes Facebook, de fils Reddit r/Nantes, de
  dailyfriends, sortirentrenous et Eventbrite, puis de résultats hors sujet dès la 10e place) : liste « où rencontrer des
  gens » refaite avec des repères vérifiés sur metropole.nantes.fr — marchés de Talensac (mardi-vendredi 8 h-13 h,
  week-end jusqu'à 13 h 30), Petite-Hollande (samedi 8 h-13 h), Zola (jeudi) et marché paysan de l'île de Nantes (mardi
  16 h-19 h, halle du Solilab), 108 jardins collectifs dont 56 partagés et 27 familiaux, Rendez-vous de l'Erdre (40e
  édition du 24 au 30 août 2026, entrée libre, une centaine de concerts), Voyage à Nantes (4 juillet-6 septembre 2026),
  annuaire des associations nantaises ; FAQ « le week-end » ajoutée, description remaniée, villes proches Rennes,
  Angers, Bordeaux (au lieu de Paris), `updated` au 23/12 ; 893 mots, similarité max du site inchangée (Besançon /
  Rouen 23,6 %). Santé : 117 URLs en 200, aucune erreur (lien Cloudflare `/cdn-cgi/l/email-protection` seul) ;
  Lighthouse mobile / 94-100-100, Nantes 100-100-100. Positions (treg MCP, 5 requêtes, 0,028 $, lecture de
  `breadcrumb`) : absent du top 30 sur « application » et « appli pour se faire des amis », Nantes, « rencontrer des gens
  à rennes », « se faire des amis à montpellier ». Maillage : 0 page orpheline sur 117 indexables, ≥ 3 liens contextuels
  partout, profondeur ≤ 3. Prochaine action : enrichir Lille (6e volume ville) ; décision du propriétaire : vérifier
  l'indexation dans Search Console (le site ne ressort sur aucune requête depuis le 21/12).
- 24 décembre 2026 : **amélioration de `/se-faire-des-amis/lille/`** (6e volume ville, 150/mois ; absent du top 30 ;
  première page de « rencontrer des gens à lille » faite de coupdunsoir, de sites de rencontre — mignonne, bicupid,
  clubs-de-rencontres, superencontre, clubamitie —, d'un fil Reddit r/Lille et de formeet, puis dès la 10e place des
  résultats hors sujet ; « se faire des amis à lille » : entrepotes, Reddit, atelatoi, onvasortir) : liste « où
  rencontrer des gens » refaite avec des repères vérifiés — 35 marchés (lille.fr), Wazemmes place de la Nouvelle Aventure
  (mardi et jeudi 7 h-13 h, dimanche 7 h-14 h, halles du mardi au dimanche), place du Concert (mercredi, vendredi,
  dimanche matin), Braderie 2026 (samedi 5 à 8 h-dimanche 6 à 18 h, plus de 2 millions de visiteurs, lilletourism.com),
  jardins partagés (clés, chantiers, fêtes) et six jardins familiaux officiels (lille.fr), Forum des associations et du
  bénévolat ; Village de Noël retiré (fin le 30/12) ; FAQ « où rencontrer » et description remaniées, `updated` au
  24/12 ; 896 mots, similarité max du site inchangée (Besançon / Rouen 23,6 %). Santé : 117 URLs en 200, aucune
  erreur ; Lighthouse mobile / 91-100-100, Lille 100-100-100. Positions (treg MCP, 5 requêtes, 0,030 $, lecture de
  `breadcrumb`) : absent du top 30 sur « application pour se faire des amis », Lille (×2), « près de chez soi » et
  « se faire des amis à strasbourg ». Maillage : 0 page orpheline sur 117 indexables, ≥ 3 liens contextuels partout,
  profondeur ≤ 3. Prochaine action : enrichir Rennes ou Montpellier (7e-8e volumes) ; décision du propriétaire :
  vérifier l'indexation dans Search Console (aucun classement depuis le 21/12, alors que les SERP villes deviennent hors
  sujet dès la 10e place).
- 25 décembre 2026 : **amélioration de `/se-faire-des-amis/rennes/`** (7e volume ville ; absent du top 30 ; première
  page de « rencontrer des gens à rennes » faite de sites de rencontre — rencontre-rennes, jecontacte, coupdunsoir,
  elitesingles, oulfa, superencontre, mignonne —, puis hors sujet dès la 10e place ; « se faire des amis à rennes » :
  toutsurmacommune, annuaire d'Ille-et-Vilaine, coupdunsoir, madmoizelle, Reddit r/Rennes, Meetup) : marché des Lices
  précisé (samedi matin, environ 300 commerçants, depuis 1622, deuxième de France selon Bretagne Tourisme), fest-noz et
  festival Yaouank (novembre, « le plus grand fest-noz de Bretagne », tourismebretagne.com), jardins partagés (carte
  open data de Rennes Métropole), Maison des associations 6 cours des Alliés et France Bénévolat 35 (programme MDA) ;
  nouvelle FAQ « fest-noz quand on débute », FAQ et description remaniées, villes proches Nantes, Angers, Brest (Lille
  retirée), `updated` au 25/12 ; ≤ 900 mots. Santé : 117 URLs en 200, aucune erreur ; Lighthouse mobile / 91-100-100,
  Rennes 100-100-100. Positions (treg MCP, 5 requêtes, 0,030 $, lecture de `breadcrumb`) : absent du top 30 sur Rennes
  (×2), « site pour se faire des amis », « se faire des amis à nice », « rencontrer des gens à paris ». Maillage :
  0 page orpheline sur 117 indexables, ≥ 3 liens contextuels partout, profondeur ≤ 3. Prochaine action : enrichir
  Montpellier ; décision du propriétaire : vérifier l'indexation dans Search Console (aucun classement depuis le 21/12).
- 26 décembre 2026 : **amélioration de `/se-faire-des-amis/montpellier/`** (9e volume ville, 110/mois ; absent du top 30 ;
  première page de « se faire des amis à montpellier » faite de groupes Facebook, de fils Reddit, de PayeTonPote,
  quintonic, yebLue et gareauxamis, puis hors sujet dès la 10e place ; « rencontrer des gens à montpellier » : unicis,
  dailyfriends, monspeeddate, superencontre, montpellier-en-fete, madmoizelle, clubs-de-rencontres, oulfa) : liste « où
  rencontrer des gens » enrichie de repères vérifiés — marché des Arceaux sous l'aqueduc Saint-Clément (mardi et samedi
  7 h-13 h 30, environ 80 producteurs, montpellier-france.com), 24 Maisons pour tous et plus de 500 activités
  (montpellier.fr), 35 jardins partagés confiés à des associations (montpellier.fr), Antigone des associations un dimanche
  de début septembre (date 2026 non reprise, non confirmée sur une source officielle) ; nouvelle FAQ « quand on vient
  d'arriver », FAQ « où rencontrer » et description remaniées, villes proches Nîmes, Marseille, Perpignan (au lieu de
  Marseille, Toulouse, Nice), `updated` au 26/12 ; ≤ 900 mots, similarité max Montpellier / Nîmes 8,5 % (site : 16,7 %).
  Santé : 117 URLs en 200, aucune erreur, aucun lien interne cassé ; Lighthouse mobile / 93-100-100, Montpellier
  100-100-100. Positions (treg MCP, 5 requêtes, 0,028 $, lecture de `breadcrumb`) : absent du top 30 sur Montpellier
  (×2), « application » et « appli pour se faire des amis », « se faire des amis à toulouse ». Maillage : 0 page
  orpheline sur 117 indexables du sitemap, ≥ 3 liens contextuels partout, profondeur ≤ 3. Prochaine action : enrichir
  Marseille ou Strasbourg ; décision du propriétaire : vérifier l'indexation dans Search Console (aucun classement
  depuis le 21/12).

## 6. Blog d'actualité et GEO

Blog : `/blog/` (liste), `/blog/<article>/`, flux `/blog/rss.xml`. Un article part d'une actualité (étude, fête,
saison, événement d'une ville) et la relie à la façon de rencontrer du monde, puis à Minimoa (une aide parmi d'autres).
Ajouter un article : un fichier dans `apps/web/src/content/editorial/blog/` (type `BlogPost`), une ligne dans `POSTS` de
`blog.ts`, son aperçu (`editorial-og.mts` puis `build.py --og-pages`). `pnpm test` contrôle : 700-1 400 mots,
« L'essentiel » de 3 à 5 phrases, sources (chaque lien externe du texte en fait partie), au moins 3 liens internes dont
un guide, Minimoa cité. Pas d'actualité inventée : chaque date et chaque chiffre vient d'une source officielle vérifiée.

GEO (assistants et moteurs génératifs) :

- `/llms.txt`, généré au build : présentation factuelle de Minimoa et liste des guides, villes et articles.
- « L'essentiel » en tête de chaque article : phrases autonomes, datées et sourcées, faciles à citer.
- JSON-LD `BlogPosting` (`abstract`, `citation`, `keywords`), `Blog` sur la liste, FAQPage, fil d'Ariane.
- `robots.txt` laisse passer tous les robots (dont ceux des assistants) ; sources citées en clair en fin d'article.

- 19 novembre 2026 : premier article, `/blog/fetes-fin-annee-2026-rencontrer-du-monde/` (Fête des Lumières à Lyon du
  5 au 8 décembre 2026, marchés de Noël, étude Solitudes 2026 de la Fondation de France).
