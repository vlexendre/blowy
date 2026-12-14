# Mouvement — règles et inventaire

Minimoa est une app de peluches vivantes : tout ce qui est touché répond, et les pets jouent avec l'écran.
Le mouvement sert à trois choses : **répondre** (j'ai bien appuyé), **expliquer** (d'où ça vient, où ça va),
**donner vie** (le pet existe même quand on ne fait rien). Rien d'autre.

## Règles
1. **Jamais bloquant.** Aucune animation ne retarde une action ; tout reste touchable pendant qu'elle joue.
2. **Court.** Interface : 90 à 320 ms. Seuls les moments de fête (objet débloqué, niveau, lien créé) durent plus,
   et se coupent d'un tap.
3. **Du poids.** Une peluche s'écrase et rebondit : ressorts pour ce qui a une masse (pets, objets, feuilles,
   boutons), courbes simples pour le reste (fondus, glissements).
4. **Une vedette par écran.** Un seul mouvement attire l'œil à la fois ; le reste est discret et décalé (cascade).
5. **Fil natif.** Uniquement `transform` et `opacity`, via Reanimated (worklets). Pas de `setState` par image.
   Les boucles s'arrêtent quand l'écran n'est pas au premier plan ou que l'app passe en arrière-plan
   (`useLoop`, `useMotionActive`). Une ligne de liste ne s'anime qu'à sa première apparition (`Appear once`).
   Les gestes (Gesture Handler) ont des réglages stables (`useMemo`) : un geste recréé pendant un appui est annulé.
6. **« Réduire les animations »** : plus de déplacements ni de boucles ; on garde des fondus courts et les
   changements d'état. Aucun contenu ne doit dépendre d'une animation pour être lisible. Lire le réglage avec
   `useReducedMotion` de `@blowy/ui` (réglage du système, forçable par `MotionHost`/`MotionProvider`), et faire les
   fondus avec `fadeTo` (sinon Reanimated saute directement à la fin quand le système réduit les animations).
7. **Le toucher va avec.** Chaque retour visuel important a son retour haptique (léger pour un appui,
   moyen pour une réussite, notification pour une fête ou une erreur).
8. **Déterministe.** Les comportements « au hasard » des pets suivent une graine (id du pet + minute courante) :
   même rendu aux tests, jamais deux fois de suite la même blague.

## Jetons (`packages/ui/src/theme.ts` → `motion`)
| Nom | Valeur | Usage |
|---|---|---|
| `instant` | 90 ms | retour d'appui, bascule |
| `fast` | 160 ms | fondus, petites apparitions |
| `base` | 240 ms | entrées de cartes, changements d'onglet |
| `slow` | 420 ms | barres, compteurs, révélations |
| `scene` | 700 ms | fêtes, entrées de pet |
| `stagger` | 45 ms | décalage entre deux éléments d'une cascade (8 éléments max, le reste arrive d'un bloc) |
| ressort `spring.press` (= `press`) | raide, sans rebond (amort. 30, raideur 520, masse 0,6) | boutons |
| ressort `spring.pop` (= `pop`) | un rebond (14 / 180) | pastilles, tuiles, bulles |
| ressort `spring.soft` | lent, sans rebond (20 / 110) | feuilles, panneaux |
| ressort `spring.plush` | deux rebonds amortis (8 / 170 / 0,9) | pets et objets |
| courbes `curve.standard` · `out` · `in` · `inOut` | Bézier `[x1, y1, x2, y2]` | glissements · entrées · sorties · boucles (`ease.*` de `lib/motion`) |

Les noms historiques (`motion.press`, `motion.pop`, `fast`, `base`, `slow`, `breath`) restent valables.

## Primitives (`packages/ui/src/motion/`, exportées par `@blowy/ui`)
`Appear` (fondu + montée + légère échelle, `delay`, `once` pour les listes), `Stagger` (cascade d'enfants), `PopIn`,
`Shake` (erreur), `Pulse` (attirer l'œil, 2 battements puis repos), `CountUp` (nombre qui défile comme un compteur
mécanique), barres animées (`ProgressBar`, `NeedMeter` : dépassement léger, transformations seulement),
`Shimmer` (squelettes, `Skeleton`), `Loader` (chargement en ligne : trois boules de poils qui rebondissent), `Burst` (cœurs — seulement pour l'affection envers son propre minimoa, jamais pour une relation (spéc. §27) —, étoiles, étincelles, confettis, « z » en vues simples),
`TypingDots`, `useFlyTo` (un objet vole d'un point à un autre), `useBurst` (explosion au-dessus de tout), `useReveal`
(mot à mot : bulles, titres), feuille à ressort (`SheetTemplate`), interrupteur à ressort (`Toggle`), indicateur d'onglet
glissant (`SegmentedTabs`, `SlotTabs`, `BottomTabBar`), petite scène en plusieurs temps (`useSceneSteps`), bouton à
maintenir à anneau (`HoldButton`). Tout élément touchable passe par `Pressable` (enfoncement
adapté à la taille, rebond au relâchement, `bounceKey` pour confirmer un changement d'état).

**Racine** : `MotionHost` (une fois, dans `app/_layout.tsx`) fournit le calque des vols, explosions et pets qui passent
la tête, et met les boucles en pause quand l'app passe en arrière-plan. Chaque écran s'enveloppe dans `ScreenMotion`
(`src/core/motion.tsx`, `useIsFocused` d'expo-router → `MotionFocus`) pour couper ses boucles quand il n'est plus au
premier plan. Mode d'emploi détaillé et recettes : `packages/ui/README.md` → « Mouvement ».

## Film d'ouverture (`packages/ui/src/motion/film/`, `features/intro`)
Premier lancement sans session, avant la bienvenue : un film de 19 s (120 bpm) entièrement codé, dessiné avec **Skia**
(`@shopify/react-native-skia` : shaders SkSL, glyphes un à un, contours, masques, flous ; sur le web, CanvasKit chargé
avant le film par `features/intro/skia.web.ts`). **Une seule horloge** (`withTiming` linéaire de 0 à 19 000 ms) ;
chaque élément calcule son état à l'instant `t` (images clés, ressorts en forme exacte, impulsions : `timeline.ts`),
si bien que tout reste calé et qu'un même `t` donne la même image.
- Kit (`@blowy/ui/film-skia`, entrée séparée : chargée seulement par le film) : `SkFlood` (coupe ou jaillissement
  liquide), `SkGrain`, `SkGlow` (point, halo, anneau), `SkRipples`, `SkShock`, `SkBands` (mot en bandes qui se
  recalent), `SkOutline` (contour puis remplissage, lettre par lettre), `SkWindow` (le mot, fenêtre sur l'aplat
  suivant), `SkTicker` (colonne d'affiche), `SkFall` (lettres qui tombent, s'empilent, s'éteignent), `SkOrbit` (texte
  sur un cercle), `SkSoft` (phrase qui sort du flou), `SkGrowWord` (une lettre devient un anneau), `SkPet` (poses en
  verre, ombre portée de couleur, reflet, traînées). Gabarit `FilmTemplate` (« Passer », une phrase pour VoiceOver).
- Caractères du film (OFL, noms dans `filmFont` de `@blowy/tokens`) : Bricolage Grotesque 800, sa version étroite
  Condensed corps optique 96 (instance écrite par `apps/mobile/scripts/film-fonts.py`, qui vérifie les accents des
  cinq langues) et Open Runde 400 (droit, arrondi, approche −1 %) pour les phrases douces. Chasses mesurées : `displayMetrics.ts` (`packages/ui/scripts/display-metrics.py`).
- Partition (scènes, temps, mots par clé de `locales/intro.ts`, une idée par scène) : `features/intro/partition.ts` ;
  ses tests vérifient la durée, l'ordre, les cinq langues, les mots qui tiennent et la règle « jamais plus de trois
  changements d'aplat par seconde ».
- La fin n'imite pas la bienvenue : le film compose le **vrai** écran Bienvenue posé dessous (`WelcomeTemplate`,
  prop `entrance`, une progression par élément, rendu au repos inchangé), efface son fond, et se retire sans qu'un
  pixel change. Jamais joué avec « Réduire les animations », ni pour une personne connectée ; l'écran de lancement
  natif est sa première image (`splash-dot.png`).

### Film des étoiles (W-B5b) et gain d'un soin (W-Soin)
Même kit (`packages/ui/src/motion/film`), même principe : une horloge, une partition pure (`stars.ts` :
`starsTimeline`, `kick` — un rebond qui s'annule exactement, pour que le repos soit la maquette au pixel près).
`BilanTemplate` : Nino en pied entre et se pose ; une pastille par réponse s'allume sur une nappe de lumière, puis se
change en grande étoile de verre (`FlyingStar`, 84 pt au sommet, rotation, traînée) avec éclats (`Sparks`) ; à
chaque impact, la pastille du total pulse, une onde part (`ShockRing`), le total roule d'un cran avec un rebond
(`RollingNumber`), Nino saute, le halo gonfle, le téléphone vibre ; « + N ÉTOILES » claque, les jauges se remplissent
et « plus net » claque ; éclat, bouton. `StarGainChip` (W-Soin, « + 10 ») : la même étoile en version courte
(moins d'une seconde). « Réduire les animations » : l'état final directement.

## Les pets jouent avec l'écran (`PetActor`, `PetPeek`, `PetRefresh`, `KeyboardPeek`, `HelloPeek`, `PetEntrance`, `PetRise`)
- **Poses du pack** (`PetActor` dès 96 pt ou habillé) : chaque humeur est une pose en pied (même ligne de sol) ; on
  passe de l'une à l'autre en fondu-enchaîné de 130 ms au creux d'un petit rebond (fondu seul en animations réduites).
  Soins : `mange` (il croque la pomme), `joue` (il attrape la balle et la garde), `dodo`, câlin `joie` ; refus `boude` ;
  `arrive` (il entre en marchant, de profil), `check`, `think` (`pense`), `wave` (`coucou`) ; `strike(pose)` en tient une.
  Accueil, un moment par ouverture (`homeEntrance`, `features/home/logic.ts`) : il arrive en marchant, fait coucou après
  plus de 12 h, t'accueille bras ouverts après plus de 3 jours ; la nuit (passé son premier jour) il bâille sans s'endormir.
  Jamais de bouderie ni de pose « délaissé » à l'écran (ADA-2027, item 6).
- **Au repos** : respiration (écrasement léger), petit saut de temps en temps, changement d'expression bref
  (les 9 émotions de chaque espèce servent à ça ; habillé, il s'exprime par le corps et de petits signes : étincelles,
  goutte, « ! », « z »), regard vers ce qu'on vient de toucher. L'humeur change au creux d'un petit écrasement
  (jamais deux poses superposées). Chapeaux et signes suivent le corps avec un temps de retard.
- **Touché** : s'écrase, sourit, un cœur s'envole. Deux taps : saute. Appui long : se blottit.
- **Attrapé** : on peut le prendre et le déplacer ; il s'étire, a l'air surpris, revient en rebondissant quand on
  le lâche ; lancé vers un bord, il rebondit sur le cadre de l'écran (écrasé contre le bord). Arbitrage : un glissé
  d'abord horizontal l'attrape, un glissé d'abord vertical fait défiler l'écran ; après un appui de 0,35 s on le tient
  dans tous les sens (sans bouger : il se blottit). Tant qu'on le tient, l'écran ne défile plus.
- **Soins** : `feed` une fraise tombe dans sa bouche ouverte, il croque ; `play` une balle rebondit, il saute après ;
  `nap` la lumière baisse, il dort, des « z » montent, il s'étire au réveil ; `cuddle` il se serre, cœurs. Refus : `no`
  (il fait non de la tête, goutte de sueur). Aussi `joy`, `wave`, `surprise`.
- **Il sort du bas** (`PetRise`) : grand, rogné par le bord bas de l'écran, il monte, cligne des yeux ou regarde
  autour de lui, et redescend s'y cacher ; décor sans toucher (temps fort du caractère).
- **Cache-cache** (`PetPeek`) : le pet sort d'un bord de l'écran (coin bas, côté, suspendu en haut), regarde,
  se cache si on le touche et ressort ailleurs. Utilisé pour : états vides, erreurs (triste), hors ligne,
  tirer pour rafraîchir (il grimpe à mesure qu'on tire), fin de liste (il sort quand on tire trop loin),
  clavier ouvert (il regarde par-dessus le clavier), changement d'onglet (il passe la tête au-dessus de la barre),
  retour dans l'app (il salue).
- **Têtes surprises : rares** (`peekBudget`, partagé par la barre d'onglets et `HelloPeek`). Changement d'onglet : environ
  une fois sur dix (tirage déterministe : id du pet + n° du changement + minute) ; jamais deux têtes à moins de 3 min ;
  rien dans les 20 premières secondes de la session. Retour dans l'app : après au moins 1 min d'absence, au plus une fois
  par session (une chance sur deux). Uniquement sur un écran à onglets au premier plan (barre visible) et jamais par-dessus
  une feuille (`useOverlay`) : rien sur un écran poussé, l'inscription ou une modale. Les `PetPeek` liés à un état (état
  vide, hors ligne, page inconnue, lien disparu, clavier) restent tels quels : ils sont sur place (`inline`) ou suivent leur écran.
- **Il s'endort** (règle pure `petSleep({ now, bornAt })`, `motion/sleep.ts`) : jamais les premières 24 h après sa naissance
  ni pendant l'inscription ; jamais d'emblée ni la nuit (22 h – 7 h : il bâille seulement). Le jour, après 25 s sans
  toucher l'accueil, il dort, des « z » montent ; état `sieste` de V6-GAccueil : puce « Fait la sieste », bulle « Zzz… »
  à côté de la série, bouton blanc « Le réveiller » à la place des soins (`PetStage sleep`) ; un tap le réveille aussi.
  `PetActor` ne dort jamais par défaut (`sleepAfter` vaut `null`) : aucun geste caché sans équivalent visible.
- **Jamais gênant** : un pet ne recouvre ni un bouton, ni un champ, ni du texte utile ; il ne capture pas les
  touches destinées à ce qu'il y a dessous (sauf sur lui-même). `PetPeek` reste hors des zones sûres (`safe` : sous
  l'en-tête, au-dessus de la barre d'onglets ou du clavier) ; par défaut seulement dans les coins bas.
- **Soin glissé** (accueil) : appuyer 0,14 s sur un soin puis glisser soulève son picto (jeton rond, au-dessus du doigt) ;
  le pet le suit des yeux en se penchant, prend un air gourmand, puis ouvre la bouche (`surpris`) quand il arrive tout
  près ; lâché sur le pet, le picto entre dans sa bouche et le soin part (même mutation qu'un tap) ; lâché ailleurs, il
  revient en ressort. Le tap reste identique ; un soin refusé ou inactif ne se glisse pas (il tremble au tap). Un glissé
  immédiat fait défiler la page ; une fois le picto soulevé, la page ne défile plus.
- **Chargements** : jamais de roue. Écran ou liste : squelettes (`Skeleton`, reflet `Shimmer`) à la forme du contenu ;
  bouton ou soin : `Loader` (trois boules qui rebondissent, à l'encre du bouton, libellé gardé en place) ; tirer pour
  rafraîchir : le pet qui grimpe (`PetRefresh`, accueil) ou trois boules jaunes qui se remplissent puis rebondissent
  (`ScreenTemplate`). Animations réduites : boules fixes, reflet arrêté.
- **En-têtes** : corps défilant en pleine hauteur ; barre du haut collée, verre flouté qui s'allume dès qu'on défile (le
  contenu passe dessous, rien n'est caché au repos) ; petit titre qui apparaît quand le grand titre d'un onglet sort.
- **Sur le web** : pas de tirage élastique (donc pas de pet dans `PetRefresh`), pas d'événement clavier (`KeyboardPeek`
  n'apparaît pas), pas de vibration. Tout le reste fonctionne.

## Inventaire par écran
| Écran | Vedette | Micro-interactions |
|---|---|---|
| Lancement | le pet entre en courant et se pose (`PetEntrance`) | fond qui s'éclaire |
| Bienvenue | les bulles du chat s'écrivent une à une | bouton qui respire une fois, pet qui passe la tête |
| Entrée en scène | les quatre pets sortent du bas de l'écran l'un après l'autre (`PetRise`) | grande ligne qui monte à chaque pet ; clin d'œil ou regard autour ; tap = ligne suivante |
| Créer son pet | le pet choisi saute au centre | les autres se penchent pour regarder ; le nom tapé fait hocher le pet |
| Questions (hôte) | la bulle de l'hôte s'écrit (« … » puis mot à mot) | petit pet qui fait « pop » à l'arrivée ; barre continue qui avance d'un cran depuis l'étape d'avant |
| Caractère (quiz) | la carte choisie s'incline et part | la jauge de la question file vers le pôle choisi et s'éclaire dès le toucher ; 1re question sans toucher : les deux cartes se soulèvent l'une après l'autre (deux fois, une fois par session) ; l'hôte saute de joie à chaque réponse ; la bulle se réécrit |
| Caractère (temps fort) | le pet sort du bas de l'écran dans des étoiles | verdict mot à mot ; puces des deux traits en « pop » ; il regarde autour |
| Prénom / date / ville | — | grand champ souligné qui s'allume au focus ; date fausse : secousse ; trop jeune : pet triste qui se retourne |
| Promesse | l'anneau se remplit autour de « promis » (`HoldButton`) | le bouton s'enfonce pendant l'appui ; plein : coche dessinée, le pet saute de joie, étoiles |
| Compte (code) | chaque chiffre fait « pop » | secousse sur code faux ; coche dessinée sur code bon ; connexion : le pet regarde par-dessus le clavier |
| Préparation | les lignes se cochent une à une (`PrepChecklist`) | pourcentage qui défile, barre avec dépassement ; erreur : tout s'arrête, le pet s'inquiète |
| Tout est prêt | le pet saute de joie, confettis (`ReadyHero`) | titre mot à mot puis la phrase |
| Accueil (pet) | réaction au soin (croque, saute, dort, cœurs) | bulle à côté de la série (réplique d'un soin, 3,5 s ; « Zzz… », « Bien joué. À demain ! »), annoncée à VoiceOver ; pet attrapable ; il s'endort ; tirer pour rafraîchir (`PetRefresh`) ; soin glissé jusqu'au pet ; cartes de l'état du moment en `Appear` (une fois) |
| Série | la mèche se rallume (braise → jaillit → se pose, étincelles) à la 1re visite, chiffre qui défile depuis 0 ; record : confettis | jours faits cochés un à un ; prochain objet qui bat deux fois ; objets en cascade |
| Accueil (Ton chemin) | l'étape du jour bat deux fois (`CheminStepRow`, `Pulse` ; fixe en animations réduites) | liste virtualisée ; fondu au-dessus de la barre d'onglets ; rien en boucle |
| Séance | la bulle du minimoa se réécrit à chaque question | carte choisie qui s'incline ; curseur à ressort ; réaction du minimoa d'après le nom du serveur (`namedMotion` : `hop` → saute de joie, `confetti` → fête ; inconnu : rien) ; réaction écrite qui monte (`PopIn`) ; minimoa animé (Masko, s'il est réglé) : il réfléchit à chaque question, rit ou applaudit à chaque réponse (`mascotMomentFor`) |
| Fin de séance | le chiffre de la série défile d'un cran, la flamme fait « pop » (`StreakRise`) ; minimoa animé : il applaudit dans la révélation | palier : confettis et puce (moins de 3 s, coupée d'un tap) ; révélation puis personne du jour en cascade ; objets gagnés : `UnlockCelebration` |
| Son caractère | les barres de la vision se remplissent depuis le centre, l'une après l'autre | jauges du style en petit, même mouvement ; entrées en cascade |
| Garde-robe | l'objet vole de sa tuile jusqu'au pet, qui rebondit | tuiles en cascade ; objet verrouillé qui tremble ; « bientôt » qui brille ; indicateur d'emplacement glissant ; « nouveau » qui scintille ; retirer : l'objet saute du pet et rentre dans sa case |
| Objet débloqué | l'objet tombe, rebondit, confettis | titre mot à mot ; tap pour passer |
| Chats | bandeau « Nino a croisé quelqu’un » qui s'ouvre | lignes en cascade ; pastille non-lu qui rebondit ; étincelles de vie qui palpitent quand une vie est en danger ; bandeau « Déjà croisés » replié en bas |
| Chat | la bulle envoyée monte depuis le champ | « … » avant un message de minimoa ; tête du minimoa qui sort avec sa bulle ; bouton envoyer qui se transforme ; étincelle de vie qui se brise ou revient ; interrupteur des minimoas (en-tête) qui fait « pop » et pâlit quand on les coupe ; appui long sur un message : la bulle s'enfonce, la feuille « signaler » monte |
| Le lien | la série avance sous tes yeux quand le deuxième écrit : le chiffre défile d'un cran, la flamme saute (ressort `plush`), confettis depuis elle, vibration de fête (`LinkTodayHero`) | à la 1re visite, la flamme grandit et le chiffre défile depuis 0 ; jours de la semaine cochés un à un ; cartes en cascade (une fois par lien) |
| Le lien : étapes | — | étapes en cascade ; photos d'avant qui se posent comme des cartes |
| Le lien : niveaux (dans l'onglet « Le lien ») | la marche atteinte s'allume | barre vers le niveau suivant ; confettis au passage |
| Lien endormi | le minimoa dort et respire doucement | « Le réveiller » : il se lève et sourit (fondu seul en animations réduites) |
| Rencontres | les cartes arrivent en éventail | « saluer » : le minimoa fait signe, onde autour du bouton ; accepté : les deux minimoas se courent dessus et se cognent |
| Une rencontre | les deux minimoas entrent par leur côté | les repères « toi » et l'autre glissent du centre de chaque piste vers leur tiers, l'un après l'autre (ressort `pop`) ; « saluer » : ton minimoa fait signe, onde |
| Carte | les minimoas se posent dans la zone, du centre vers l'extérieur (une fois par session) | au repos, chaque autocollant flotte doucement (décalés) ; touché, il sautille et sa fiche glisse de la droite ; onde jaune autour de toi ; silhouettes floues qui respirent lentement ; « saluer » : onde depuis le bouton ; la puce « plus loin » et le pied arrivent après la carte |
| Moi / réglages | — | interrupteurs à ressort ; lignes qui s'enfoncent ; copie du lien : coche ; suppression : minimoa qui fait non ; notifications : l'heure choisie passe en jaune avec un petit rebond |
| Barre d'onglets | l'icône active rebondit, la pastille jaune glisse | pastilles qui « pop » à l'arrivée d'un message ; rarement (≈ 1 fois sur 10, 3 min de pause), le pet passe la tête au-dessus de l'onglet choisi ; retour dans l'app : parfois, il salue (une fois par session au plus) |
| Feuilles | montée à ressort, fond qui s'assombrit | se ferment en glissant vers le bas, suivent le doigt ; Minimoa+ : feuille haute (`bare`), on la tire par sa barre du haut ou en tirant le contenu au-delà du haut (iOS), la croix la fait redescendre |

### Détail : inscription et Moi
- **Bienvenue** : le panneau se pose, le pet glisse depuis le bord droit (rogné par le panneau : la coupe du buste ne se
  voit jamais) et salue ; « … » puis chaque message ; le bouton respire une fois. Touché : il s'écrase, des étincelles s'envolent.
- **Entrée en scène** (`StageTemplate` + `PetRise` + `useSceneSteps`) : nino, suzie, gaston puis pia montent du bord bas
  (ressort `plush`, rognés par le bord : la coupe du buste reste sous l'écran), clignent des yeux (l'image « dodo » posée
  par-dessus, opacité seule) ou regardent autour d'eux, puis redescendent quand le suivant arrive ; une grande ligne par
  pet. 1,15 s par pet (≈ 4,6 s sans toucher) ; un tap passe à la ligne suivante, « passer » va au choix. Rien n'attend.
- **Créer son pet** : un calque par espèce toujours monté (aucune image à charger au moment du saut) ; le choisi bondit de
  sa pastille et s'écrase en se posant, l'ancien rentre dans la sienne, le fond change en fondu, puis les trois autres
  passent la tête par les bords (gauche, haut, droite) en se penchant. Le nom tapé le fait hocher la tête.
- **Hôte** (`HostBubble`, tous les écrans de questions) : le petit pet vivant (`PetActor`) fait « pop », puis la bulle
  écrit sa question ; une nouvelle question réécrit la bulle (même taille dès le départ, rien ne saute).
- **Caractère** : une question par écran ; la réponse choisie s'incline et part, l'hôte saute de joie, la question
  suivante arrive (0,42 s, l'action n'attend pas). Temps fort : le pet monte du bas (1/3 de l'écran au plus : il ne
  touche jamais les puces), étoiles en se posant, verdict mot à mot, puces en « pop », « touche pour continuer ».
- **Promesse** : maintenir « promis » remplit l'anneau en 1,1 s (deux demi-disques qui tournent : rotations seules) ;
  un simple tap le termine seul en 0,28 s (accessibilité). Plein : vibration « fête », coche, le pet saute dans des
  étoiles, la suite arrive 1,4 s plus tard (toucher le bouton plein y va tout de suite). Animations réduites : plein d'un
  coup, en fondu.
- **Préparation** : **seule exception** à « jamais retarder une action », dans ces limites : une ligne cochée toutes les
  0,52 s, la dernière (et 100 %) seulement après la réussite de la création, 2,5 s au plus de plus que le serveur, un tap
  passe le reste ; erreur : arrêt sur place, pas de faux 100 %.
- **Tout est prêt** : le pet saute de joie (`react('joy')`), confettis depuis lui, titre mot à mot.
- **Compte** : chaque case gonfle quand un chiffre y tombe ; code bon : vague verte, les cases se rejoignent en coche
  (pendant que l'aiguillage cherche la suite : la navigation n'attend pas).
- **Date / 18+** : date fausse : secousse ; trop jeune : le pet, triste, soupire, se retourne (de dos) et flotte.
- **Moi** : cascade à la 1re visite (`onceKey`), chiffres qui défilent, pastille du pet en « pop », copie : coche ;
  supprimer : le pet (vivant, triste) fait non quand « supprimer » est écrit, et encore à la confirmation.
- **Page inconnue** : le pet surpris passe la tête au-dessus du titre (`EmptyState peek`).

### Détail : rencontres, chat, carte (V7)
- **Pourquoi** (`AxisCompare`, `VisionMatch`) : à l'apparition, les deux repères partent du centre de la piste et glissent
  vers leur tiers (ressort `pop`, 90 ms de décalage par axe). Deux repères au même tiers restent côte à côte. Animations
  réduites : fondu, repères déjà posés.
- **Interrupteur des minimoas** (`MinimoaSwitch`) : au changement, le visage s'écrase puis rebondit (`pop`) ; coupé, il
  pâlit et une pastille rouge apparaît. L'appel part tout de suite (optimiste), un refus le remet.
- **Répliques des minimoas** : même entrée que les autres bulles (« … » puis texte en « pop ») ; leur style (voile coloré,
  pointillés pour une relance, cadenas pour un garde-fou) est statique.
- **Carte** (`ZoneMap`, `MapSticker`, `MapBlob`) : les autocollants atterrissent (ressort `plush`) du plus proche au plus
  loin, 110 ms d'écart, une fois par session (`useFirstTime('carte:land')`) ; au repos, flottement de 3 pt (boucle
  `useLoop`, coupée hors écran et en animations réduites) ; les silhouettes floues respirent (opacité, échelle). Sur iPhone,
  la carte Apple garde les mêmes autocollants dans ses annotations ; gratuit, elle ne bouge pas (gestes coupés).

## Minimoa animé (Masko)

Pour certaines espèces, un personnage animé fait par [Masko](https://masko.ai) remplace l'image du minimoa (séance et fin
de séance pour l'instant). **Rien n'est codé en dur dans l'app** : l'API dit quel personnage jouer.

| Pièce | Où |
|---|---|
| Réglage par espèce (adresse de livraison, clé d'application, défauts de Nino) | `apps/api/src/config/mascots.env.ts` |
| Contrat : `mascot` (facultatif, nullable) dans `GET /v1/chemin/seance` : `{ provider: 'masko', url, appKey, events: { happy, think, cheer } }` | `MascotZ`, `packages/contract/src/v7/chemin.ts` |
| Règles pures (réaction du serveur → moment, repli) | `packages/ui/src/motion/mascot.ts` (tests : `mascot.test.ts`) |
| Composant | `AnimatedMascot` (`packages/ui/src/molecules`) ; utilisé par `HostBubble`/`SeanceQuestion` (`mascot`, `mascotMoment`, `mascotKey`) et `RevelationCard` |
| Lecteur | `@masko/player-react-native` (module Expo : lié par l'autolinking au `expo prebuild` / build EAS, pas de plugin de configuration) |

- **Trois moments**, déclenchés une fois (`fire`), il revient seul au repos (`neutre`) : `happy` (il rit), `think` (il
  réfléchit), `cheer` (il applaudit). Les noms d'événements viennent du serveur (`events`). Séance : `think` à l'arrivée
  de chaque question, à une réponse le moment qui correspond au nom d'animation de la réaction (`think` → réfléchit ;
  `confetti`, `party`, `stars`, `clap`, `dance` → applaudit ; tout le reste, absent ou inconnu → rit). Fin : `cheer`.
- **Jamais d'écran vide** : l'affichage habituel (`PetActor`, `PetImage`) reste en place jusqu'à la première pose du
  personnage, puis s'efface en fondu (`fadeTo`). Retour à l'affichage habituel si : pas de réglage (`mascot` null ou
  absent : vieille API, autre espèce), lecteur absent (web, Expo Go, ancien client de dev), « Réduire les animations »
  (pas de boucle : l'affichage habituel sait déjà se tenir tranquille), erreur avant la première pose (pas de réseau
  au premier lancement, release introuvable), rien de montré en 12 s, ou plantage du lecteur (`PlayerBoundary`).
  Un moment demandé pendant le chargement est joué dès qu'il se montre (dans les 4 s).
- **Son coupé** par défaut (`sound={false}` : la voix des clips) ; attention, d'après Masko les sons d'arête jouent
  quand même : une release de mascotte pour l'app ne doit pas en avoir.
- **Pause** quand l'écran n'est plus au premier plan (`useMotionActive` → `pause()` / `play()`) ; le lecteur se met
  aussi en pause seul hors de sa fenêtre ou app en arrière-plan. Il garde ses fichiers : hors ligne, il rejoue ce qu'il
  a déjà téléchargé.
- **Confidentialité** : le lecteur, quand il lit un canvas par son adresse, envoie à Masko un identifiant d'installation
  aléatoire (`Masko-Install-Id`, comptage des copies actives) ; son manifeste de confidentialité le déclare (« Device
  ID », analytique, non lié à la personne, pas de pistage). À reporter dans les informations de confidentialité de la
  fiche App Store (docs/APP-STORE-CONNECT.md) avant la sortie du build qui l'embarque.
- Lecteur d'écran : le personnage est une image nommée (`accessibilityLabel` : le nom du minimoa) ; rien ne dépend de
  lui pour être lisible.

### Ajouter une espèce animée
1. Sur masko.ai, avec le compte de l'équipe : créer le **canvas** de l'espèce (corps entier, fond transparent), avec
   l'état de départ `neutre` (boucle de repos) et les événements `action::happy`, `action::think`, `action::cheer` (une
   fois chacun, retour seul à `neutre`), **sans son d'arête**. Le publier (**release**).
2. Prendre l'adresse de livraison du canvas (`https://api.masko.ai/v1/canvases/<id>/delivery`) et la **clé
   d'application** du personnage (`masko_app_…`, publique : elle ne lit que ses releases). Jamais une clé de compte.
3. Railway (API) : `MASKO_<ESPÈCE>_URL=<adresse>` (`MASKO_SUZIE_URL`, `MASKO_GASTON_URL`, `MASKO_PIA_URL`) ; si le
   personnage est sous une autre clé d'application que Nino, ajouter d'abord la clé par espèce dans `mascots.env.ts`.
   Pour l'avoir sans réglage, l'ajouter à `DEFAULT_MASKO_URLS`.
4. Aucune version de l'app à sortir : le prochain `GET /v1/chemin/seance` l'envoie. Couper une espèce :
   `MASKO_<ESPÈCE>_URL=off` ; tout couper : `MASKO_ENABLED=0`.
5. Un nouveau fournisseur (autre que `masko`) serait une valeur d'enum en plus dans une réponse : la lecture tolérante
   retire alors tout `mascot` (affichage habituel), voir docs/VERSIONING.md.

## Banc d'essai
`apps/mobile/app/dev/motion.tsx` (route `/dev/motion`) : chaque primitive et chaque comportement des pets, avec des
boutons pour les déclencher et un interrupteur « réduire les animations ».

### Détail : la mèche (`StreakFlame`)
- Posée par `crest` sur `PetActor` / `PetStage` (au-dessus de la tête, ancre `headTop`) : elle suit le corps ; en humeur
  « buste » (sommeil…), elle descend avec la tête. Taille : 62 % à 1 jour, pleine à 100 jours (log) ; rien à 0.
- Vacille en boucle (`useLoop`, en pause hors écran) ; `igniteKey` change → rallumage (braise, jaillit à 135 %, ressort
  `plush`, étincelles, vibration « réussite »). Animations réduites : flamme fixe, rallumage en fondu.
