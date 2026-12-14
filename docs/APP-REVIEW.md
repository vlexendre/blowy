# App Review : compte de revue, notes et réglages

Réponse au constat B1 de `docs/AUDIT-APPLE.md` (l'examinateur ne peut pas atteindre les rencontres, les chats, l'IA,
le signalement ni le blocage). **Source unique** des notes de revue et du compte de revue : ce document dit ce que le
propriétaire règle, comment préparer le compte, et le texte exact à coller dans App Store Connect › Version › App
Review Information. Le reste d'App Store Connect (classement d'âge, App Privacy, abonnements, adresses) :
`docs/APP-STORE-CONNECT.md`. Ordre de mise en production (migrations, variables, contrôles) : `docs/LIVRAISON.md`.

## 1. Comment ça marche

- **Une adresse de revue**, configurée sur le serveur (`REVIEW_EMAIL`, `REVIEW_CODE`), peut se connecter sur l'app de
  production par « Connexion par e-mail » (lien replié sous le bouton Apple, visible de tous, rien de caché). Toute
  autre adresse, un mauvais code ou un serveur sans ces variables reçoivent la même réponse « Adresse ou code
  incorrect. » ; 10 essais par adresse IP et par quart d'heure, 60 par heure en tout. Sans les variables, la connexion
  par e-mail est fermée.
- L'API ouvre une **vraie session Supabase** pour cette adresse (compte créé s'il manque, lien de connexion à usage
  unique échangé aussitôt côté serveur, aucun e-mail envoyé) ; l'app la pose avec `setSession`.
- À l'inscription de ce compte, **puis à chaque connexion par le code**, le serveur lui pose un **monde d'exemple**
  remis à neuf, visible de lui seul (`profiles.review_world`, règle dans `Audience`) :
  - 8 personnes fictives compatibles avec lui (vision proche de la sienne, sexes variés : il ne filtre rien),
    autour de sa zone (sans zone : Paris, posée comme zone choisie à la main), et qui suivent sa zone s'il en change ;
  - un **coucou reçu** (Rencontres) ; des **rencontres expliquées** (3 points communs, 1 différence) ; des
    « potes de potes » proposés même sans position ;
  - un **lien ouvert avec Léa** (ou un autre prénom selon le compte) : conversation de 9 jours, série de 5 jours, et des
    répliques des minimoas de chaque rôle — brise-glace, relance après 3 jours de silence, remarque, garde-fou (visible
    du seul compte de revue) ; l'autre personne a **déjà accepté la lecture par l'IA**, l'examinateur voit donc la
    demande d'accord (prestataire nommé) à la première ouverture ; quand il écrit, la personne fictive **répond** et
    les minimoas réagissent ;
  - un lien après **quelques jours de silence** (« C’est calme en ce moment. ») ;
  - sa **série** du défi du jour (6 jours, historique), **deux habitudes**, le **bilan de la semaine passée** ;
  - la **carte** : épingles dans la zone, « 3 minimoas plus loin » ; le **paywall** compte les personnes compatibles ;
  - **Signaler** et **Bloquer** marchent sur ces personnes (le signalement est enregistré, marqué « compte de revue »
    dans l'administration, sans alerte ni escalade ni suspension).
- Les personnes fictives **ne sont pas de vrais comptes** : comptes d'authentification bannis, sans mot de passe,
  adresses `…@review.blowy.invalid` (aucun e-mail ne part), jamais montrées à un vrai compte (rencontres, carte,
  coucous, invitations, « 3 mots », compteur du paywall), et le compte de revue ne voit aucun vrai compte. Elles sont
  **hors statistiques** (fonction SQL des chiffres du jour, jour d'activité jamais noté, propositions jamais comptées).
- **IA** : sans clé (`ANTHROPIC_API_KEY` absente ou `AI_KILL_SWITCH=1`), tout reste démontrable avec des lignes
  déterministes (répliques de règle, bilan en modèle de phrases, preuve d'habitude comptée « pas sûr », donc acceptée).
- **Remise à neuf** : à chaque connexion par le code, ou `POST /v1/review/reset` avec le jeton du compte de revue.
  Supprimer le compte de revue (Moi › Réglages › Supprimer mon compte) supprime aussi ses personnes fictives.
- **Langue** : le monde est écrit dans la langue de l'app au moment de la connexion (en-tête `Accept-Language` de
  `POST /v1/review/session` et `/reset`, adoptée par le profil avant de poser le monde) : messages des personnes
  fictives, répliques de leurs minimoas, réponses automatiques, bilan. L'examinateur d'Apple a un iPhone en anglais :
  tout est en anglais, même si le compte a servi en français avant. Changer la langue du téléphone en cours de session
  ne réécrit pas les messages déjà posés : se reconnecter (ou `/reset`) les repose dans la nouvelle langue.

## 2. Ce que le propriétaire règle

### Railway (service de l'API), variables
| Variable | Valeur | Note |
|---|---|---|
| `REVIEW_EMAIL` | une adresse à vous, par ex. `appreview@minimoa.app` | une seule ; jamais publiée ailleurs que dans les notes de revue |
| `REVIEW_CODE` | 10 caractères au moins, tirés au hasard (par ex. `openssl rand -hex 6`) | l'API refuse de démarrer en production avec moins de 10 |
| `ADMIN_EMAILS` | adresses de l'équipe de modération | reçoivent les alertes de signalements (audit M9) |
| `ADMIN_URL` | facultatif : adresse de l'administration | liens des alertes ; défaut `WEB_URL` + `/admin` |
| `RESEND_API_KEY`, `MAIL_FROM` | déjà prévues | sans elles, ni alertes ni rappel d'essai par e-mail |

Les deux premières vont ensemble (l'une sans l'autre : l'API refuse de démarrer). Les retirer après la validation
d'Apple ferme la connexion par e-mail ; les remettre avant chaque soumission (ou les laisser : l'adresse est inconnue
du public et le code est limité en essais).

### Supabase
- Authentication › Providers › **Email** : doit rester **activé** (c'est le défaut) : l'API ouvre la session de revue
  par un lien de connexion à usage unique. L'app ne propose aucune inscription par e-mail au public. Garder
  « Confirm email » activé. **Non vérifié** contre un vrai projet : si Supabase refuse le lien quand le fournisseur
  Email est coupé, c'est ce réglage.

### Apple (pour les e-mails, audit M3)
- Certificates, Identifiers & Profiles › Services › **Sign in with Apple for Email Communication** : enregistrer le
  domaine et l'adresse d'envoi (`MAIL_FROM`), sinon le relais `@privaterelay.appleid.com` refuse les e-mails
  (rappel de fin d'essai, avertissements de modération). Activer SPF/DKIM sur le domaine d'envoi (Resend le guide).

### Préparer le compte avant la soumission (une fois)
1. Sur un iPhone **réglé en anglais** (comme celui de l'examinateur) avec la version TestFlight : Bienvenue › créer son minimoa, passer le test de vision, répondre aux
   écrans, jusqu'à « Connexion ». Toucher **Connexion par e-mail**, saisir `REVIEW_EMAIL` et `REVIEW_CODE`,
   « Se connecter ». La localisation peut être refusée : le compte reçoit alors Paris comme zone choisie à la main
   (changeable tout de suite dans Rencontres ou Moi › Réglages › Ma position), et le monde se place autour.
2. L'inscription se termine : le monde d'exemple est posé. Vérifier Encounters, Chats (Léa, Malo), la carte, et
   qu'aucun texte n'est en français.
3. Me › Settings › Sign out. L'examinateur se connectera par « I already have an account » et retrouvera un monde neuf,
   dans la langue de son iPhone.

## 3. Notes de revue (à coller, en anglais) — version 1.1.0, collées dans App Store Connect le 14 décembre 2026

Remplacer `<review e-mail>`, `<code>` et `<moderation e-mail>`.

```
Minimoa is an app for adults (18+) to get to know compatible people nearby; what those connections become is up to them (friends or more). Each user raises a small glass creature ("minimoa") that learns their vision of life (12 situations, then daily questions) and introduces them only to people nearby who share it, always explaining why (things in common, one difference). No swiping.

WHAT'S NEW IN 1.1.0
New look (night, glass), new onboarding: the egg hatches, the user names it, answers the 12 situations and sees what the creature understood, then optional Minimoa+. Care (feed, play, sleep), wardrobe and stars.

DEMO ACCOUNT (sample data visible to this account only, reset at each sign-in, in the iPhone's language)
1. Welcome screen: tap "I already have an account".
2. Below the Apple button, tap "Sign in with email".
3. Email: <review e-mail>  Code: <code>, then "Sign in".
Sign in with Apple is the public sign-in. If you delete the demo account, sign in again with the same email and code.

WHERE TO LOOK
- Minimoa (home): the creature, care buttons, the daily questions, the wardrobe (top).
- Encounters: an introduction ("Say hello"), compatible people with reasons; "Around you" map: without Minimoa+ it only shows how many compatible people are in the area, never who.
- Chats: a chat with a fictional person who replies. Faces are blurred until both people said hello.
- Me: "AI and you", Settings (account, photo, location, blocked people, legal pages, Delete my account), Minimoa+.

AGE
Date of birth is asked before sign-in; under 18, sign-up stops and nothing is stored. The server checks again.

LOCATION
Only while the app is open. The exact position is never stored (rounded to a ~300 m grid); others see a rounded, shifted position, never live; "Discreet" mode hides the user. Free radius 10 km. If location is refused, the user picks a city by hand for free (change: once every 30 days; anytime with Minimoa+) and still gets introductions.

THIRD-PARTY AI (Anthropic, United States)
Disclosed where data is given and listed in Me > "AI and you".
(1) Chats: an AI reads recent messages (no names) so the creatures can react, only if BOTH people agree on the consent sheet shown at first opening.
(2) Habit proof photos: sent only after explicit consent ("Yes, check with AI" / "No AI check"); deleted within 24 h.
(3) Profile photos are safety-checked on upload (stated in the picker).

SAFETY AND MODERATION (Guideline 1.2)
- Report and block: on any introduction ("..." > "Report or block") and in any chat ("..." menu, or long-press a message > "Report this message").
- Filtering: names and messages are filtered server-side. Clear violations (threats, hate, minors, commercial sex, scams) are not delivered; borderline ones are delivered and flagged. Profile photos are checked; refused photos are deleted.
- Reports reach moderators by email immediately when urgent, otherwise daily; target handling 24 h. Accounts reported as a minor are suspended pending review.
- Contact: <moderation e-mail> (support: support@minimoa.app).
- Account deletion: Me > Settings > Delete my account (immediate; revokes the Sign in with Apple token).

MINIMOA+ (auto-renewable, optional)
Me > Minimoa+, or at the end of sign-up (skippable). Yearly, monthly, weekly; no free trial. Prices come from StoreKit. The sheet shows the billed price, auto-renewal and how to cancel, "Restore purchases", Terms of Use and Privacy Policy. Minimoa+ adds: who is around on the map, up to 20 km instead of 10, 10 introductions a day instead of 3, change city anytime, more habits and groups, premium wardrobe items. Everything else is free. Purchases are verified by our server; sandbox purchases are accepted.
```

## 4. Ce qui reste à vérifier sur un vrai projet (non vérifié ici)

- La session de revue contre un vrai Supabase (`generateLink` puis `verifyOtp` ; création des comptes fictifs
  bannis avec un identifiant imposé) : testé seulement en mémoire.
- L'envoi réel des e-mails (Resend, relais d'Apple) : testé en mémoire (`ConsoleMailer`).
- Le monde d'exemple sur l'iPhone de l'examinateur (TestFlight) : parcouru sur l'export web en local, navigateur en
  anglais (en-US) : aucun texte en français.
