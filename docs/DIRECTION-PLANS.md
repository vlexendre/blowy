# Direction — Minimoa « Plans »

7 décembre 2026 · pour toute l'équipe · le détail technique est dans `docs/adr/0001-plans.md`, les écrans dans `docs/PLANS-MAQUETTE.md`.

## La promesse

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

**Première vidéo à tourner** (25 à 35 s, verticale, dans la ville de lancement) : écran filmé, la créatrice lit trois titres à voix haute, choisit le plus absurde, touche « J’en suis », le flou tombe ; coupe ; elle pousse la porte du bar. Titre à l'écran dès la première seconde. Uniquement de vrais plans d'ambassadeurs.

## Principes

- **Ton** : doux, avec de l'esprit. L'absurde vient des titres ; l'interface reste calme. Aucun reproche, aucune vente sur un état vide ou raté.
- **Amitié entre inconnus.** Une rencontre peut devenir autre chose ; l'app n'a ni mode ni mot pour cela.
- **Sécurité visible, jamais menaçante** : photo prise à l'inscription, lieu public choisi dans une liste, jamais une femme ou une personne non binaire seule face à des hommes, à deux seulement en lieu fermé et fréquenté avant 22 h, « Entre filles », signaler en deux touches. L'app ne dit jamais pourquoi elle attend.
- **Sobriété et vérité** : trois onglets, une action par écran, aucune fonction cachée ; jamais de faux plan, des nombres réels, un chat vraiment effacé.
- **ADA 2027.** L'histoire tient mieux qu'avant : *le compagnon · le lien · la ville*. **Social Impact** : nous dirons combien de tablées ont eu lieu et combien de liens en restent, pas des minutes d'écran. **Delight and Fun** : la tournée, le flou qui tombe, l'histoire de la tablée, trois moments signés. L'inclusivité reste le plancher : aucune règle de tablée ne révèle un genre.

## Indicateurs et seuil d'arrêt

Mesurés par semaine, dans la ville, côté serveur (administration, vue « Plans ») :

| Indicateur | Cible à 6 semaines |
|---|---|
| Plans ayant eu lieu (le chiffre qui compte) | 40 par semaine, dont la moitié posés par d'autres que les ambassadeurs |
| Plans confirmés / plans posés | ≥ 50 % |
| Plans ayant eu lieu / plans confirmés | ≥ 70 % |
| Personnes assises une 2e fois dans les 14 jours | ≥ 35 % |
| Bonjours rendus par plan ayant eu lieu | ≥ 1 |
| Sécurité | aucun incident grave ; titres relus dans l'heure le soir |

**Seuil d'arrêt** — le 15 février, si moins de 10 plans par semaine ont lieu hors plans d'ambassadeurs, ou si moins de 30 % des plans posés sont confirmés, « Plans » n'est pas la version candidate et aucune deuxième ville n'ouvre. Un incident grave de sécurité suspend l'ouverture, quelle que soit la courbe.

## Calendrier

| Date | Jalon |
|---|---|
| 13 déc. | ADR accepté, socle (règles, contrat, base) |
| 4 janv. | Lot 1 en TestFlight interne : une soirée complète |
| 11 janv. | Ambassadeurs de la ville sur TestFlight ; première vidéo tournée dans la semaine |
| 24 janv. | Lot 2 : tournée, histoire de la tablée, cartes à partager |
| **1er fév.** | **Gel des fonctions** (lot 3 : Minimoa+, villes, 5 langues) |
| 15 fév. | Point de non-retour : indicateurs lus, décision écrite |
| **1er mars** | **Version candidate** envoyée à Apple |
| 12 avr. | Fin de la finition |

## Décisions encore ouvertes (pour le fondateur)

1. **Quelle ville ?** Recommandation : celle où tu peux être présent aux vingt premiers plans ; à défaut, Lyon (compacte, identité forte, déjà sur la première capture).
2. **Les quotas** (1 plan posé par semaine en gratuit, 1 par jour avec Minimoa+, 2 rejoints par jour). Recommandation : confirmer, offrir Minimoa+ aux ambassadeurs pour ne pas brider l'offre, revoir à 30 jours.
3. **La photo.** Recommandation : la photo de l'inscription est la photo de profil, sans comparaison de visages ; remplacer « C’est bien toi. » par une phrase que l'app peut tenir.
4. **La feuille Minimoa+.** Recommandation : produits inchangés, deux prix à l'écran (annuel avec essai, mensuel), e-mail aux abonnés avant la sortie.
5. **Le 15 février.** Recommandation : accepter dès maintenant le seuil ci-dessus et garder la version actuelle publiable jusqu'à cette date.
