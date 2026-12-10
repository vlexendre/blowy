# ADR 0001 — Refonte « Plans »

- **Statut** : accepté (fondateur, 7 décembre 2026 ; voir « Décisions du fondateur » en fin de document). **Amendé le même jour à 17 h 52 : la section « Correction du 7/12 : le minimoa au cœur », en fin de document, prévaut** sur le contexte (« trois onglets », « sont supprimés : soins… »), sur les §2, §3, §8, §10, §12 et §14 là où elle les contredit.
- **Date** : 7 décembre 2026.
- **Auteur** : Fable (stratégie et architecture produit).
- **Références** : `docs/PLANS-MAQUETTE.md` (§1, §6, §7 prévalent), `docs/ARCHITECTURE.md`, `docs/VERSIONING.md`, `docs/ADA-2027.md`, `docs/DIRECTION-PLANS.md`.

## Contexte

Décision du fondateur (7/12/2026) : l'app devient « Ton quartier, ce soir, de nouveaux amis. » Un plan = un titre libre (≤ 60 caractères, modéré), un moment (ce soir ou ce week-end), un lieu public pris dans une liste, une tablée de 2 à 6, confirmé dès 2 partants sous les règles de sécurité de §1.4 du cahier. Le minimoa compose la tablée et raconte son histoire ; le flou tombe à la confirmation ; le chat du plan s'efface le lendemain à midi ; le lendemain, « C’était comment ? » et les bonjours mutuels deviennent des liens. Photo prise sur le moment obligatoire à l'inscription. Trois onglets : Quartier · Chats · Moi. Sont supprimés de l'app : chemin des 60 univers, soins obligatoires, niveaux, séries.

Contraintes non négociables :

1. **Production en ligne** : contrat par ajout, migrations additives, les anciennes builds marchent contre l'API déployée (`docs/VERSIONING.md`). `policy.json` dit `tolerantSinceBuild: null` : **aucune valeur d'enum nouvelle ne part dans une réponse lue par une ancienne build**.
2. **Règle 2.5.19** : aucune fonction cachée dans le binaire. On supprime, on ne masque pas. L'adaptation se fait côté serveur, par build (précédent : `APP_IOS_ADA_BUILD`).
3. **Règles du dépôt** : API seul écrivain ; règles dans `packages/domain` (pur) ; ports + adaptateur mémoire ; « qui voit qui » seulement dans `Audience` ; un `XxxJobs.runDue(now)` idempotent par module.
4. **Calendrier ADA** : gel des fonctions le 1er février 2027, version candidate le 1er mars.
5. **Lancement dans cinq villes en même temps** — Paris, Lyon, Marseille, Bordeaux, Lille — chacune amorcée par de vrais ambassadeurs. Jamais de faux plan montré à un vrai compte.

## Décision

### 1. Modèle de domaine (`packages/domain/src/plans/`, pur, sans horloge ni aléa)

Fichiers : `model.ts`, `rules.ts` (statuts, fenêtres, quotas), `safety.ts` (confirmation), `compose.ts` (mise en avant, histoire), `title.ts` (règles de titre), `index.ts` ; tests `plans.test.ts`.

| Objet | Champs utiles | Remarques |
|---|---|---|
| `Place` (lieu) | `id`, `zoneId`, `name`, `kind`, `street` (voie sans numéro), `point`, `timezone`, `status` | `PLACE_KINDS` = `bar`, `bistrot`, `cafe`, `restaurant`, `cafe_jeux`, `cinema`, `musee`, `marche`, `parc`, `place`, `balade`. `isIndoorBusy(kind)` est vrai pour les sept premiers seulement (lieux fermés et fréquentés). |
| `Plan` | `id`, `hostId`, `placeId`, `title`, `startsAt`, `localDay`, `timezone`, `capacity` (2 à 6, qui pose compris), `womenOnly`, `minTable` (2 ou 3, figé à la création), `status` | Le moment (`tonight`, `weekend`) se déduit de `localDay` et du jour courant, il n'est pas stocké. |
| `Seat` (place à la tablée) | `planId`, `userId`, `role` (`host`, `guest`), `status` (`pending`, `confirmed`, `left`, `removed`), `joinedAt`, `confirmedAt` | La tablée = les places `pending` et `confirmed`, dans l'ordre d'arrivée. |

**Fenêtres** (constantes de `rules.ts`, décidées) : « ce soir » = début le jour même entre 17 h et 23 h 30 ; « ce week-end » = samedi ou dimanche qui vient, début entre 9 h et 23 h 30, posable à partir du jeudi ; un plan se pose au moins 90 min avant son heure ; on peut s'asseoir jusqu'à l'heure du plan.

**Statuts d'un plan et transitions** (`nextPlanStatus`, testé cas par cas) :

| De | Vers | Quand | Qui |
|---|---|---|---|
| `open` | `confirmed` | `confirmedSeats()` rend une tablée pour la première fois | à chaque arrivée ou départ |
| `open` | `expired` | 60 min avant l'heure, toujours pas confirmé (écran `pas-assez`) | `PlanJobs` |
| `open`, `confirmed` | `cancelled` | qui pose annule, est supprimé ou suspendu ; ou la tablée confirmée retombe sous 2 avant l'heure | cas d'usage, `PlanJobs` |
| `open`, `confirmed` | `removed` | modération (titre, lieu, signalements) | administration, filtre |
| `confirmed` | `ended` | heure du plan + 3 h | `PlanJobs` |

`expired`, `cancelled`, `removed`, `ended` sont terminaux. « A eu lieu » n'est pas un statut mais un fait mesuré (`took_place`, §11).

**Règle de confirmation et de sécurité** (`safety.ts`) — une seule fonction, sans effet de bord :

```ts
export type SeatGender = 'femme' | 'homme' | 'non_binaire' | 'non_dit';
export const isProtected = (g: SeatGender) => g === 'femme' || g === 'non_binaire';
/** 2 seulement en lieu fermé et fréquenté, pour un début avant 22 h (heure locale) ; sinon 3. */
export function minTable(kind: PlaceKind, localStartHour: number): 2 | 3;
/** Identifiants des places confirmables, [] si le plan ne peut pas être confirmé. `seats` : actives, par ordre d'arrivée. */
export function confirmedSeats(i: { hostId: string; minTable: 2 | 3; seats: readonly { userId: string; gender: SeatGender }[] }): string[];
```

Algorithme : (1) si la tablée compte **exactement une** personne protégée, elle est mise de côté (sa venue attend) ; (2) si qui pose n'est pas dans le reste, rien n'est confirmé (un plan ne se confirme jamais sans qui le pose) ; (3) si le reste compte moins de `minTable` personnes, rien n'est confirmé ; (4) sinon le reste est confirmé.

Conséquences voulues, à écrire en tests (table de vérité, 25 cas au moins) :
- homme pose + femme arrive → personne n'est confirmé ; un 2e homme arrive → les deux hommes confirmés, elle attend ; une 2e femme ou personne non binaire arrive → tout le monde confirmé ;
- femme pose + hommes arrivent → rien tant qu'une 2e personne protégée n'est pas là ;
- « Je préfère ne pas le dire » n'est jamais protégée et ne compte jamais comme 2e personne protégée ; **lecture stricte décidée** : face à elle, une femme seule attend aussi (on ne sait pas qui elle est) ;
- « Entre filles » : toutes protégées, donc confirmé à 2 (ou 3 selon le lieu et l'heure) ;
- parc, place, marché, balade, ou début à 22 h et plus : jamais à 2.

**La confirmation d'une place est acquise** (`confirmedAt` ne s'efface pas : les visages ont été vus). Si un départ laisse une personne protégée seule, l'app ne « dé-confirme » rien : le chat dit « Sasha quitte la table. », elle voit la tablée, se retirer reste libre et sans reproche. Si la tablée confirmée retombe sous 2 avant l'heure, le plan est `cancelled` et chacun est prévenu.

**Personne de nouveau ne rejoint une personne protégée restée seule** : si la tablée active compte exactement une personne protégée et qu'elle est déjà confirmée (sa voisine est partie), aucune nouvelle place n'est confirmée ; les nouveaux (hommes ou « Je préfère ne pas le dire ») attendent l'arrivée d'une deuxième personne protégée, puis tout le monde est confirmé. Parade à la complice qui s'assoit pour faire confirmer une femme puis repart avant l'arrivée d'amis de qui pose.

Une place en attente **garde sa place** (première arrivée, première assise : une règle de sécurité ne pénalise pas) et s'affiche floue comme les autres. Aucun écran, aucune réponse d'API ne porte la raison de l'attente ni un genre.

**Quotas** (`rules.ts`, `PLAN_LIMITS`, branchés sur `entitlements(plus)`) — validés par le fondateur, à revoir 30 jours après l'arrivée des ambassadeurs, sur la mesure. Minimoa+ est offert aux ambassadeurs (`profiles.plus_until` posé par l'administration, journalisé) pour ne pas brider l'offre :

| Règle | Gratuit | Minimoa+ |
|---|---|---|
| Plans posés | 1 par semaine (lundi → dimanche, `mondayOf`) | 1 par jour |
| Plans rejoints | 2 par jour de plan, qui pose compris, jamais deux plans à moins de 2 h d'écart | idem |
| Personnes du jour | 1 | 3 |
| Villes | **sa ville** : voir, poser, rejoindre | les quatre autres en plus (`changeCity`, existant) |

Un plan `expired`, ou annulé avant toute arrivée, ne consomme pas le quota (`canPose` rend `{ allowed, nextOn }` ; l'écran `limite` lit `nextOn`). Rejoindre est gratuit et le reste.

**Effacement du chat** : `chatErasesAt(localDay, timezone)` = le lendemain du plan à 12 h, heure du lieu. Passé cet instant les messages sont **supprimés** (lignes effacées, pas masquées) ; le plan, ses places et son titre restent (souvenirs, liens, mesure).

### 2. Contrat (`packages/contract/src/v7/plans.ts`, tout par ajout)

| Route | Rôle | Erreurs nouvelles |
|---|---|---|
| `GET /v1/plans?moment=&city=` | Quartier : zone, compteurs « ce soir » / « ce week-end », plan mis en avant et sa phrase, liste, mes plans | — |
| `GET /v1/plans/mine` | « Plans en cours » de Chats | — |
| `GET /v1/plans/:id` | fiche (`PlanDetailZ`) | `not_found` |
| `POST /v1/plans` | poser (`PosePlanBody` : `title`, `day`, `time`, `placeId`, `capacity`, `womenOnly`) | `title_refused`, `plan_limit`, `place_unlisted`, `plan_too_late`, `photo_required` |
| `POST /v1/plans/:id/join` · `/leave` · `/cancel` | « J’en suis », « Me retirer », « Annuler mon plan » ; idempotents | `plan_full`, `join_limit`, `photo_required` |
| `GET`/`POST /v1/plans/:id/messages` · `POST …/read` | chat du plan (clé d'idempotence comme les liens) | `plan_chat_closed`, `content_refused` |
| `GET`/`POST /v1/plans/:id/after` | lendemain : ressenti (`super`, `sympa`, `bof`, `absent`) et bonjours | — |
| `GET /v1/places?near=&q=` | lieux de la liste autour d'une zone | — |
| `GET`/`POST /v1/tastes` | les 5 questions, la question du jour (facultative) | — |
| `GET /v1/public/plans/:code` | page web d'un plan partagé : titre, moment, type de lieu, zone, places, minimoas ; ni visage ni prénom | — |

Formes clés : `PlanCardZ` (`id`, `title`, `startsAt`, `place: { kind, band }`, `spot` arrondi, `seatsTaken`, `capacity`, `womenOnly`, `featured`, `hostPet`) ; `PlanDetailZ` ajoute `status`, `my` (`none`, `pending`, `confirmed`, `host`), `seats: PlanSeatZ[]`, `venue` (**null tant que ma place n'est pas confirmée**), `why`, `story`, `tour` (qui pose seulement : `{ shown, joined }`, nombres réels), `chat` (`erasesAt`, `unread`). `PlanSeatZ` : `key` opaque, `face` (`FaceZ` existant), `avatarUrl`, `pet`, et `userId` + `displayName` **seulement** entre places confirmées (sauf le prénom de qui pose).

Ajouts à l'existant : `ReportBody.planId`, `ReportBody.planMessageId` (facultatifs) et motifs `titre`, `lieu_non_public` (valeur en plus dans une requête : permis) ; `Me.plans` (`photoVerifiedAt`, `genderSetAt`, `tastesDone`, `limits`) ; `OnboardBody.tastes` (facultatif) ; `Link.originPlan` (facultatif : « Rencontrés au plan de jeudi »). `POST /v1/me/onboard` garde `pet` obligatoire : la personne **choisit** son minimoa à l'inscription (espèce et nom ; décision 7 amendée), modifiable dans Moi › Compte. `GET /v1/plans` rend aussi `cities` (les cinq villes, la mienne, celles ouvertes par Minimoa+) et `cityOpen` (faux hors des cinq villes).

**Ce que voient les anciennes builds** : exactement ce qu'elles voient aujourd'hui. Toutes leurs routes restent servies (chemin, soins, série, carte des personnes, rencontres). Elles ne voient aucun plan, ne reçoivent aucune notification de plan, et leurs réponses ne gagnent aucune valeur d'enum (types de notification, avantages du paywall, motifs) : filtrage par `clientApp().build` dans les présentateurs. Nouveau réglage `APP_IOS_PLANS_BUILD` / `APP_ANDROID_PLANS_BUILD` (défaut `999999999`), lu par `shared/plans-build.ts` (`buildIsPlans`), qui implique les builds « chemin » et « ADA ». `pnpm contract:snapshot` à la sortie.

### 3. Base : tables et migrations (additives)

Migration `20261208100000_plans.sql` (tables neuves : sûres sur base peuplée), puis `…_plans_fk_validate.sql`.

| Table | Colonnes | Index, RLS |
|---|---|---|
| `places` | `id`, `zone_id`, `city` (check : les cinq villes), `name`, `kind` (check), `street`, `lat`, `lng`, `cell`, `timezone` défaut `Europe/Paris`, `source` (`osm`, `team`, `ambassador`, `suggestion`), `source_ref`, `status` (`draft`, `listed`, `retired`) défaut `draft`, `reviewed_at`, `reviewed_by`, `created_at` | unique `(source, source_ref)` partiel ; `(zone_id, status)` ; `(cell)` où `listed`. RLS sans politique. |
| `plans` | `id`, `host_id` (→ `profiles`, `on delete set null`), `place_id`, `zone_id`, `cell`, `title` (check 3 à 60), `starts_at`, `local_day`, `timezone`, `capacity` (check 2 à 6), `women_only`, `min_table` (check 2, 3), `status` (check), `end_reason`, `seats_version` int défaut 0, `title_review` (`pending`, `ok`, `removed`) défaut `pending`, `title_risk` smallint, `title_reviewed_at`, `title_reviewed_by`, `share_code` unique, `confirmed_at`, `ended_at`, `after_notified_at`, `chat_erased_at`, `took_place` bool nul, `review_world`, `created_at` | `(zone_id, local_day, status)` ; `(cell, local_day)` partiel sur `open`, `confirmed` ; `(host_id, created_at desc)` ; `(status, starts_at)` ; `(created_at)` partiel sur `title_review = 'pending'`. RLS sans politique. |
| `plan_seats` | `plan_id`, `user_id` (cascade), `role`, `status`, `joined_at`, `confirmed_at`, `left_at`, `feeling` (check, nul), `feeling_at`, `last_read_at` ; clé `id` (uuid) + unique `(plan_id, user_id)` (le DELETE du temps réel ne diffuse que `id`) | `(user_id, status)`. RLS : « soi : lire ses places » (`select`, `auth.uid() = user_id`). |
| `plan_messages` | calquée sur `group_messages` : `id`, `plan_id` (cascade), `author_kind` (`user`, `pet`, `system`), `author_id`, `kind` (`text`, `event`), `body`, `event`, `event_vars`, `created_at` | `(plan_id, created_at desc)`. RLS : lecture par les places `confirmed` du plan. Ajoutée à `supabase_realtime`. |
| `plan_hellos` | `plan_id`, `from_user`, `to_user`, `created_at` ; clé des trois | `(to_user, from_user)`. RLS sans politique. Jamais lue par l'autre. |
| `plan_showings` | `plan_id`, `user_id`, `featured`, `shown_at`, `pushed_at` | `(user_id, shown_at)`. Nombres réels de la tournée ; purgée à 30 jours. |
| `taste_answers` | `user_id`, `question_id`, `choice`, `source` (`onboarding`, `daily`), `answered_on` ; clé `(user_id, question_id)` | RLS sans politique. |

Colonnes ajoutées (nulles, sans réécriture) : `profiles.selfie_verified_at`, `profiles.gender_set_at` ; `links.origin_plan_id` ; `reports.plan_id`, `reports.plan_message_id`. Les clés étrangères posées sur des tables existantes le sont en `not valid`, validées dans la migration suivante. `growth_counters` n'est pas touchée (voir §11).

Concurrence : une fonction SQL `plan_seat_take(plan, user)` (`security definer`, verrou de la ligne du plan) garantit seulement la capacité et l'unicité ; l'API relit la tablée, applique `confirmedSeats` (domaine) et écrit les confirmations par comparaison de `seats_version` (nouvel essai si elle a bougé). Les règles ne vivent pas en SQL.

Temps réel : l'app s'abonne à `plan_messages` et à ses lignes de `plan_seats` pour **rafraîchir** ; tout s'affiche depuis l'API (règle 1 de l'architecture, liste des tables à compléter). Après la migration : `database.types.ts`, `check:schema`, `migrations:check`.

### 4. API (`apps/api/src/modules/plans/`, plus `places/`)

Structure habituelle (`application/*.usecase.ts`, `ports.ts`, `infrastructure/{supabase,memory}-*.repository.ts`, `interface/`). Cas d'usage : `ListPlans`, `GetPlan`, `PosePlan`, `JoinPlan`, `LeavePlan`, `CancelPlan`, `PlanChat` (lire, écrire, lu), `PlanAfter`, `PlanTable` (seul endroit qui recalcule et écrit la confirmation), `PlanJobs`. Test de bout en bout en mémoire : `apps/api/test/plans.e2e.test.ts` (la soirée type, les 5 cas de sécurité, anciens builds).

### 5. Modération des titres

1. **Filtre synchrone** (`title.ts` + `classifyText`) : nouvelle surface `plan_title` dans `decideModeration`, stricte comme un nom (refus au moindre terme listé, lien, contact), plus des listes propres au plan : domicile (« chez moi », « mon appart »), ivresse et drogue, séduction (les mots interdits du cahier §1.3), vente, emoji. Refus = `title_refused`, écran `titre-refuse`, rien n'est écrit, le texte refusé n'est jamais répété.
2. **Publication immédiate** si le filtre passe (« poser en 15 s »), avec `title_review = 'pending'`.
3. **Relecture par l'IA après coup** (`AiGateway`, fonction `moderation`, petit modèle ; un titre est un contenu public, aucun accord de lecture n'est en jeu) : verdict grave → plan `removed` (écran `retire`) et signalement automatique par `ReportDesk` ; doute → `title_risk` monte. IA indisponible : le titre reste simplement dans la file.
4. **File « Titres à relire »** (administration, vue `Plans`) : **tous** les titres `pending`, les plus risqués et les plus signalés d'abord ; deux gestes : « C’est bon » / « Retirer » (journal `admin_audit_log`). Routes `/admin/plans/titles`, `/admin/plans/titles/:id`, `/admin/plans/stats`, `/admin/places`. Engagement : relu dans l'heure entre 16 h et 23 h pendant le lancement, dans la journée sinon ; alerte de l'équipe (`report-alerts`) au-delà de 20 en attente ou de 2 h. La file est unique pour les cinq villes, filtrable par ville : prévoir une personne de relecture chaque soir, ambassadeurs exclus (ils ne modèrent pas).
5. **Signalements** : « Le titre pose problème » et « Le lieu n’est pas public » passent par `ReportDesk` (seul créateur) ; 2 personnes distinctes → plan masqué en attendant la relecture. Un message de chat signalé garde son extrait dans le signalement : l'effacement de midi ne détruit pas la preuve.

Mise en œuvre (10/12) : port `PlanTitleReviewer` (`AiPlanTitleReviewer` par la passerelle, fonction `moderation`, petit modèle ; `MemoryPlanTitleReviewer` réglable en mémoire), appelé en arrière-plan après la pose (jamais pour le monde de la revue d'Apple). Verdicts : `OK` · `DOUBT` (`title_risk` à 60) · grave (`HOME`, `DRUGS`, `SEDUCTION`, `SALE`, `SEXUAL`, `MINOR`, `THREAT`, `HATE`, `SPAM` → `removed`, motif `moderation`, signalement `source: filter`, `plan_ended_early` à chaque place, qui pose compris). Masquage : colonne `plans.hidden_at` (migration additive `20261211100100_plans_hidden`) posée quand deux personnes distinctes ont signalé « titre » ou « lieu_non_public » (signalements ouverts ; après un « C’est bon », seuls les nouveaux comptent) ; le titre repasse `pending`. Un plan masqué n'est vu que de qui pose et des places actives ; un plan retiré, de qui pose et des personnes qui y avaient une place ; la page publique répond introuvable. File : `GET /admin/plans/titles?city=` (plans vivants `pending`, masqués d'abord, puis risque, puis ancienneté, avec le nombre de signalements ouverts) ; `POST /admin/plans/titles/:id { decision: ok | remove }`, journalisé (`dismiss` / `delete`, visant qui pose, titre et identifiant dans le motif). Alerte de l'équipe (fait le 10/12) : étape de `PlanJobs` (`PlanTitleAlerts`), par le `Mailer` vers `ADMIN_EMAILS`, au-delà de 20 titres en attente (`volume`) ou quand un titre attend depuis plus de 2 h (`late`) ; chaque titre annoncé est réservé (`plans.title_alerted_at`, migration additive `20261211100400_plans_title_alert`) : une alerte ne repart que pour des titres nouveaux ; aucun titre dans l'e-mail. Journal : actions propres `plan_title_ok` / `plan_title_remove` (contrainte élargie, `20261211100300` puis validation `20261211100350`) ; `AdminAuditEntry.kind` (ajout) donne l'action exacte, `action` garde un repli (`dismiss`, `delete`) pour les anciens lecteurs. Vue « Titres à relire » dans `apps/admin` (filtre par ville, masqués d'abord, deux gestes confirmés).

### 6. Audience (blocages, discret, suspendus)

Tout passe par `Audience` ; nouveaux usages `plan`, `table`, `present`.

| Règle | Effet |
|---|---|
| Qui pose est supprimé, suspendu, bloqué (un sens ou l'autre) ou d'un autre monde de revue | le plan n'existe pas pour moi (`not_found`, absent de la carte) |
| J'ai un blocage avec une personne assise | le plan n'existe pas pour moi : « plus jamais à la même table », sans rien révéler |
| « Entre filles » | vu et rejoint seulement par `femme` et `non_binaire` ; posé seulement par elles |
| Suspension d'une personne assise | sa place passe à `removed`, la tablée est recalculée ; aucune notification vers elle (`canNotify`) |
| Mode discret | n'empêche ni de poser ni de s'asseoir (acte volontaire) ; **retire la personne de « Ta personne du jour »** (usage `present`), comme l'écrit la maquette. Plus protecteur que l'ancienne règle, y compris pour les anciennes builds. |
| Visage et prénom (`Audience.tableFace`) | `clear` seulement entre deux places confirmées du même plan, jusqu'à `chatErasesAt`, ou après un lien ; sinon vignette floue (`AvatarBlurs`) ou minimoa. **Amendé le 9/12 (C10)** : un membre Minimoa+ voit les visages nets de tout plan qu'il voit, avant la confirmation, sans les prénoms. **Restreint par la revue globale (C10, I3 et C1)** : seulement les places déjà `confirmed`, jamais la place de qui pose. |
| Blocage dans une tablée confirmée (décidé) | qui bloque quitte la table, sauf s'il a posé le plan (alors la place de l'autre est retirée, avec un message neutre) ; l'écran le dit avant de valider ; un signalement reste la voie pour faire retirer quelqu'un |

Changer « Tu es » : une fois tous les 90 jours, jamais avec une place en cours (limite l'abus d'« Entre filles »).

### 7. Positions et lieux

- **Avant confirmation** : type de lieu + bande (`distanceBand` existant), et une épingle posée sur `shownPosition(lieu, plan.id)` (maille de 600 m, décalage stable). Le nom, la voie et le point du lieu ne quittent le serveur que pour une place confirmée. Jamais d'adresse numérotée ; « Itinéraire » ouvre Plans avec le nom et le point du lieu.
- **Source des lieux (décidé)** : table `places` à nous, **amorcée par un import OpenStreetMap des cinq villes** (bars, cafés, restaurants, cinémas, musées, parcs, places, marchés ; licence ODbL, mention dans Réglages › Confidentialité et conditions), puis **validée à la main** dans l'administration : seul un lieu `listed` est proposé. Un script rejouable `apps/api/scripts/import-places.ts <ville>` écrit des lieux `draft` (clé `source_ref` = identifiant OpenStreetMap, donc sans doublon) ; la vue « Lieux » valide par lot, ville par ville. **Ordre de validation** : dans chaque ville, d'abord deux ou trois **quartiers d'amorçage** contigus (ceux des ambassadeurs), 150 lieux validés au moins par ville pour le lot 1 (750 en tout), le reste de la ville aux lots 2 et 3. Les ambassadeurs proposent, l'équipe valide. Raisons : la règle de sécurité dépend du type de lieu, il doit donc être à nous et relu ; aucun coût à la requête ; aucune clause d'un fournisseur sur la conservation.
- **« Ta ville »** : celle de la zone de la personne (position, ou choix à la main, modifiable une fois tous les 30 jours : `manualAreaChange`, existant). Elle est gratuite en entier. Hors des cinq villes, la personne choisit la plus proche comme sa ville ; la carte de sa position réelle dit « Minimoa n’est pas encore dans ta ville. » (`cityOpen` faux), sans vente. Écarté : Google Places (coût, conditions de conservation), recherche MapKit sur le téléphone (le serveur ne peut pas garantir « public »), saisie libre (contraire à « dans une liste »). « Proposer un lieu » (file d'administration) arrive au lot 3.

**Mise en œuvre du lot 3 (10/12)** : vue « Lieux » de l'administration (`GET /admin/places?city=&status=&q=`, `POST /admin/places/review` — valider exige `publicPlace: true` —, `PATCH /admin/places/:id` pour le nom, le type et la rue ; propositions de l'app d'abord ; qui a proposé n'est jamais montré). Import OpenStreetMap : `pnpm --filter @blowy/api places:import <ville> [--from fichier.json] [--out dossier]` (requête Overpass des types listés, objets → lieux `draft`, identifiants stables, SQL rejouable `on conflict do nothing`) ; il n'écrit dans aucune base : le SQL est relu puis appliqué à la main. Mention « © les contributeurs d’OpenStreetMap » (ODbL) : `Places.attribution` et `PlanVenue.attribution` (5 langues), mentions légales. « Proposer un lieu » : `POST /v1/places/proposals` → `draft`, source `suggestion` ; refusé (texte qui parle d'un domicile ou d'un lieu privé, contact ou lien ; point à moins de 250 m de la zone de domicile (seulement si elle vient de la position réelle : sans position ou avec une ville choisie à la main, la relecture humaine suffit, contre-revue du 9/12) — gardée arrondie à 300 m ; hors de la ville) ; trois par jour ; colonnes `places.proposed_by` (effacée avec le compte) et `places.note` (migrations `20261211100600` et `20261211100650`). Chiffres : `GET /admin/plans/stats?weeks=` par ville et par semaine (posés, confirmés, taux sur les plans finis, ont eu lieu, annulés, pas assez de monde, retirés).

### 8. Composition de la tablée par le minimoa : sans IA au départ

Tranché : **algorithme déterministe, testable, sans IA** pour les lots 1 à 3. « Composer » recouvre trois choses :

1. **La porte** : qui peut s'asseoir (`Audience`, quotas, capacité, photo vérifiée, `confirmedSeats`).
2. **La mise en avant** (`compose.ts`, `rankPlans(viewer, plans, day)`) : score entier = accord entre les 5 réponses et le plan (verre ou activité ↔ type de lieu ; tôt ou tard ↔ heure ; « je lance » ou « j’écoute » ↔ ce qui manque à la tablée ; « par cœur » ↔ « je viens d’arriver » avec qui pose ; curiosité) + proximité (bande) + **urgence** (un plan à une personne de la confirmation passe devant ; un plan où une personne protégée attend est mis en avant d'abord auprès des personnes protégées) ; égalités départagées par `unitFromSeed(viewer|plan|jour)`. La « tournée » est la trace réelle de cette mise en avant (`plan_showings`) : les deux nombres affichés sont vrais.
3. **L'histoire** (`tableStory(seats)`) : au plus trois phrases tirées de gabarits de `packages/content` remplis par des faits vrais (réponses des personnes), avec leur version sans prénom pour la carte partagée. Une phrase ne naît que d'un fait.

Les 5 réponses sont aussi converties en signaux de vision (`tasteSignals`) pour que « Ta personne du jour » (moteur existant, `isMatchable`) marche sans l'ancien test. L'IA pourra plus tard reformuler l'histoire (gabarits en repli) : décision à part, après le gel.

### 9. Photos

Décidé : **la photo prise à l'inscription est la photo de profil, et la seule** (« Refaire ma photo » repasse par le même écran). Prise dans l'app (`expo-camera`, caméra frontale, pas d'import), envoyée par le ticket existant, contrôlée par `PhotoCheck` (contenu, mineur, publicité, plus « pas un visage entier »). **Aucune comparaison de visages, aucun gabarit biométrique, aucun prestataire** : « vérifiée » veut dire « prise sur le moment et contrôlée », avec le motif de signalement « Ce n’est pas la personne de la photo ». **Texte** : à l'état `ok` de `V7-Verif`, « C’est bien toi. » (l'app ne le sait pas) devient **« C’est dans la boîte. »**, avec la ligne grise « Floue pour les autres jusqu’à un plan confirmé. » ; nulle part l'app n'écrit qu'elle a reconnu ou identifié quelqu'un. La capture « Photo vérifiée, / lieu public » devient « Photo prise sur le moment, / lieu public ». `profiles.selfie_verified_at` est posé au verdict `ok`. IA indisponible : la personne voit la carte, mais **ne s'assoit et ne pose qu'une fois la photo contrôlée** (le minuteur rattrape en quelques minutes). Comptes existants : au premier lancement de la nouvelle version, trois écrans obligatoires (les 5 questions, « Tu es », la photo). La chaîne de vignettes floues ne change pas.

Mise en œuvre (10/12, `V7-Verif`) : pour une build « Plans », `PhotoCheck` utilise la consigne `selfieModerationSystem` (mêmes refus, plus `NOFACE` : pas le visage entier d'une seule personne ; aucune reconnaissance, aucune comparaison). `NOFACE` ou une image illisible à l'envoi : la photo est effacée, aucun signalement, l'API répond `selfie_retry` (état `refus` : « Ça n’a pas marché. Réessaie avec plus de lumière, visage entier. »), la photo d'avant reste. Rattrapage par le minuteur d'une photo en attente : `NOFACE` retire l'attente sans la marquer contrôlée (l'app repropose `V7-Verif`, `Me.plans.photoVerifiedAt` restant nul). Les anciennes builds ne changent pas.

### 10. Notifications

Nouveaux types, envoyés seulement aux builds « Plans » ; textes dans `packages/content`, langue `profiles.locale` ; jamais de prénom, de visage ni de nom de lieu.

| Type | Quand | Priorité | Catégorie (ligne de réglage) |
|---|---|---|---|
| `plan_confirmed` | ma place vient d'être confirmée | `direct` (passe les heures calmes si le plan commence avant 8 h) | Ton plan |
| `plan_joined` | quelqu'un s'assoit à ma table | `social`, regroupé | Ton plan |
| `plan_ended_early` | annulé, pas assez de monde, retiré | `direct` | Ton plan |
| `plan_message` | message du chat du plan | `direct`, délai par conversation existant | Le chat du plan |
| `plan_after` | le lendemain à 10 h, heure locale, une fois | `social` | Ton plan |
| `plan_featured` (lot 2) | le minimoa met un plan en avant, 1 par jour au plus | `ritual` | Les plans du quartier |

Mise en œuvre (10/12) : `PlanNotices` (module plans) décide qui prévenir, jamais la personne qui vient d'agir ni une place retirée ; `plan_confirmed` et `plan_ended_early` en priorité `urgent` avec `expiresAt` = heure du plan (passent les heures calmes si le plan commence avant 8 h, rien après l'heure). Clé de conversation `plan:<id>` (paquet, une fois par jour et délai par plan ; présence `planId` pour le chat ouvert). Builds « Plans » seulement : le build est noté à chaque enregistrement de l'appareil (`push_devices.app_build`), un appareil d'une ancienne build ou de build inconnue ne reçoit rien. Données du push : `kind: 'minimoa_news'` (connu de tous les builds), `planTopic` (le vrai type), `planId`, adresse `blowy://plan/<id>` (`/chat`, `/lendemain`) ou `blowy://quartier`, catégorie `minimoa_mute_plan`. Réglages : `plans` et `planChat` (+ libellés), à part de `kinds`, présents pour les builds « Plans » seulement.

Bonjour rendu : type existant du nouveau lien. Retirés pour ces builds (`isRetiredNotification` étendu) : séance du jour et son rappel, série, besoins du minimoa, premiers pas liés au chemin. Les anciennes builds continuent de recevoir les leurs.

### 11. Travaux planifiés et mesure

Une ligne dans `modules/tick/jobs.ts` : `{ name: 'plans', job: PlanJobs }`. `PlanJobs.runDue(now)`, idempotent (chaque étape filtre sur une date nulle puis la pose) :
1. plans `open` à moins de 60 min → `expired`, partants prévenus ;
2. plans `confirmed` passés de 3 h → `ended` ;
3. lendemain 10 h → `plan_after`, `after_notified_at` ;
4. lendemain 12 h → suppression des `plan_messages`, `chat_erased_at`, calcul de `took_place` (vrai si au moins 2 personnes ont répondu autre chose que « Je n’ai pas pu venir ») ;
5. ménage : `plan_hellos` sans réponse après 7 jours, `plan_showings` après 30 jours ; plan dont qui pose a disparu → `cancelled` ;
6. alerte de l'équipe sur la file des titres (`PlanTitleAlerts`) ;
7. conservation (revue globale I2) : plans supprimés 24 mois (`PLAN_KEEP_DAYS`, 730 jours) après leur jour, par lots, avec places, chat, bonjours et tournée en cascade ; liens, signalements et blocages gardent leur ligne (`origin_plan_id`, `plan_id`, `via_plan_id` à null) ; et, « jamais au-delà du dernier compte de la tablée », un plan qui n'a plus ni qui pose ni aucune place (comptes supprimés) est supprimé au tick suivant (`plans_purge_orphans`, migration `20261211100900`, par lots).

**Mesure minimale, côté serveur, sans traceur ni accord** : tout se lit dans `plans` et `plan_seats` (aucune instrumentation en plus). `AdminStatsJobs` agrège par jour et par zone : plans posés, places prises, plans confirmés, plans ayant eu lieu, délai médian de confirmation, plans expirés et annulés, bonjours et bonjours rendus, titres refusés et retirés. Vue `Plans` de l'administration.

### 12. Suppression des anciennes fonctions, sans les cacher

- **App** : suppression des écrans, hooks, composants et textes de `chemin/*`, `pet/serie`, l'onglet `(tabs)/pet` (le minimoa et la garde-robe passent dans Moi), soins, niveaux et série d'un lien, `vision`, `ta-vision`, `craft`, `pret`, `mots`. Les anciennes adresses rejoignent la table `RETIRED` de `features/notifications/url.ts` (→ `/quartier` ou `/moi`). `no-hidden-features.test.ts` reste ; la liste `FORBIDDEN` de `i18n-check` reçoit les mots interdits du cahier §1.3.
- **API** : aucune route retirée. Chemin, soins, série, rituels, carte des personnes restent servis et leurs travaux du minuteur tournent pour les anciennes builds.
- **Phase « contract »** (après l'ADA, quand `minSupportedBuild` atteint le build « Plans ») : retrait des routes, des travaux et des tables `chemin_*` avec `-- destructive-ok`.

### 13. Minimoa+

**Produits StoreKit inchangés** (`app.blowy.plus.yearly`, `.monthly`, `.weekly`, même groupe) : aucun nouvel achat intégré à faire valider, les abonnés actuels continuent. À l'écran (décidé) : deux prix, l'annuel avec son essai et le mensuel ; l'hebdomadaire n'est plus proposé aux nouveaux et reste servi à ses abonnés. **« Autres villes »** : ta ville est gratuite (voir, poser, rejoindre) ; Minimoa+ ouvre les quatre autres, pour y voir la carte, y poser et y rejoindre un plan. Rejoindre reste gratuit dans sa ville. **Amendé le 9/12 (C10)** : Minimoa+ montre les visages des plans avant la confirmation. Ce qui change est ce que l'abonnement ouvre : `entitlements` gagne `plansPosed` (`week`/`day`) et `peopleOfDay` (1/3), garde `changeCity` et `premiumItems` (la garde-robe reste). Les avantages liés aux fonctions supprimées sortent de la feuille des builds « Plans » (liste d'avantages servie par build). La feuille ne s'ouvre jamais depuis `vide`, `complet`, `efface`, `pas-venu`, `annule`, `pas-assez`, `sans-position`. Les abonnés actuels sont prévenus par e-mail avant la sortie (ce que l'abonnement ouvre change) ; la page « Conditions de Minimoa+ » est mise à jour le même jour.

### 14. Livraison en lots

| Lot | Dates | Contenu | Critères de sortie |
|---|---|---|---|
| **0 · Socle** | 7 → 13 déc. | domaine `plans/`, contrat, migrations (dev), dépôts mémoire | table de vérité de sécurité (25 cas), transitions, quotas et fenêtres testés ; `contract:check` sans cassant ; `migrations:check` et `check:schema` verts |
| **1 · La soirée type** | 14 déc. → 4 janv. (TestFlight interne) ; 11 janv. (ambassadeurs des cinq villes, API de production) | inscription (5 questions, « Tu es », photo), 3 onglets, Quartier (carte et liste), fiche, poser, « J’en suis », confirmation et flou qui tombe, chat du plan, lendemain et bonjours → liens, signaler / bloquer / quitter, filtre des titres et file d'administration, lieux des quartiers d'amorçage des cinq villes importés et validés (150 par ville), choix de sa ville, `PlanJobs`, 5 notifications, suppression du chemin, des soins, des niveaux et des séries de l'app ; français seulement | une soirée complète jouée par 6 comptes réels sur iPhone ; 150 lieux `listed` et 10 ambassadeurs inscrits dans chacune des cinq villes avant le 11 janv. ; `plans.e2e` vert ; une ancienne build installée marche sans changement contre la même API ; aucun nom de lieu ni prénom avant confirmation (test) ; signaler en 2 touches ; `pnpm typecheck && pnpm test` et export iOS verts ; grille Fable points 1, 2, 4, 17, 18, 21, 22 |
| **2 · Le minimoa travaille** | 11 → 24 janv. | mise en avant et tournée (nombres réels), histoire de la tablée, cartes à partager (tournée, histoire, souvenir), question du jour, personne du jour sur l'état vide, `plan_featured`, « Entre filles », page web d'un plan | 20 plans réels ayant eu lieu dans chacune des cinq villes ; taux de confirmation mesuré dans l'administration ; aucune carte partagée ne porte prénom, visage ou lieu (test) |
| **3 · Offre et étendue** | 18 → 31 janv. | Minimoa+ (quotas, les quatre autres villes, 3 personnes du jour, feuille à deux prix), reste des lieux de chaque ville validé, widgets et activité en direct, le mois du quartier, « Proposer un lieu », 5 langues, site et pages légales alignés | `i18n:list` vide ; achat et restauration vérifiés en bac à sable ; e-mail aux abonnés parti ; **gel le 1er février** |
| **4 · Finition ADA** | 1er fév. → 1er mars | accessibilité (VoiceOver, très grand texte, contrastes), sons, vibrations, animations réduites, passage sur iPhone de la grille complète ; aucun ajout | grille Fable entière ; `contract:snapshot` ; notes de revue à jour ; version candidate le 1er mars |
| **5 · Contract** | après mise en vente + 30 j | monter `minSupportedBuild`, retirer routes, travaux et tables du chemin | moins de 5 % d'appels d'anciennes builds dans les journaux |

Si le lot 1 glisse, on coupe dans cet ordre, jamais dans la sécurité : week-end (ce soir seul), liste en plus de la carte, partage du plan.

## Conséquences

- **Positives** : une boucle qui produit un fait vérifiable (une tablée a eu lieu) ; la sécurité est une fonction pure testée, pas une intention ; rien de neuf à faire valider côté achats ; les anciennes builds ne voient aucun changement ; la mesure ne dépend d'aucun traceur.
- **Coûts** : un module, sept tables, un écran d'administration et une relecture humaine quotidienne des titres ; une liste de lieux à entretenir par ville ; deux mondes servis par l'API jusqu'à la phase « contract » ; les comptes existants repassent trois écrans.
- **Documents à mettre à jour avec le code** : `ARCHITECTURE.md` (modules, tables, temps réel, minuteur), `SCREENS.md`, `NOTIFICATIONS.md`, `BLOWY-PLUS.md`, `ADA-2027.md` (histoire, sous-titre, onglets), `APP-REVIEW.md`, politique de confidentialité (photo, genre servant à composer les tablées, effacement du chat, lecture des titres par une IA, OpenStreetMap).
- **Risques** :
  1. **Délai** : 8 semaines avant le gel, fêtes comprises, et aucun seuil d'arrêt (décision du fondateur : on va au bout). Parade : lot 1 étroit, ordre de coupe écrit, indicateurs lus chaque lundi.
  2. **Densité par ville** : cinq villes divisent par cinq l'effort d'amorçage, la relecture et la présence sur place ; une ville peut rester vide pendant que les autres vivent. Parades : quartiers d'amorçage (deux ou trois par ville, où posent les ambassadeurs), 10 ambassadeurs au moins par ville avec Minimoa+ offert, indicateurs **par ville** dans l'administration, créateurs et vidéos envoyés d'abord vers la ville la plus dense. Une ville sous ses cibles reçoit plus d'ambassadeurs, jamais de faux plans. L'état `vide` reste honnête (« Poser le premier plan »).
  2 bis. **Charge de relecture** : titres et lieux de cinq villes dès le premier soir ; sans relecteur désigné chaque soir, l'engagement d'une heure ne tient pas.
  3. **Inférence de genre** : dans une tablée confirmée, une place encore floue est probablement celle d'une personne protégée qui attend. Aucune identité ne fuit (ni visage, ni prénom) ; la mise en avant auprès des personnes protégées raccourcit l'attente. Résiduel accepté, à surveiller.
  4. **Fausse déclaration de genre** pour voir « Entre filles » : limite de changement, photo nette vue par la tablée, signalement prioritaire. Non éliminé.
  5. **« Photo vérifiée » promet plus que le contrôle** (pas de comparaison de visages) : textes à tenir exacts (§9 : « C’est dans la boîte. », capture « Photo prise sur le moment »).
  6. **Lieu fermé ou plein** : nous ne réservons rien ; « qui pose connaît son lieu ». À mesurer par le ressenti du lendemain.
  7. **Abonnés actuels** qui perdent des avantages liés aux fonctions supprimées : prévenance par e-mail, garde-robe premium conservée.
  8. **Revue d'Apple** : contenu d'utilisateurs public (règle 1.2) → filtre, signalement, blocage, relecture sous 24 h, tous en place dès le lot 1.

## Alternatives écartées

- **Drapeau d'activation dans l'app** (Plans caché derrière un réglage) : interdit par 2.5.19 et par `no-hidden-features.test.ts`.
- **Réutiliser `groups` et `group_messages`** : modèle d'habitudes (vies, jours jugés), retiré de l'app ; le détourner lierait Plans à du code promis à la suppression.
- **Composition à heure fixe** (« Nino compose à 18 h ») : abandonnée par le fondateur ; elle retardait le flou qui tombe.
- **Composition par IA dès le lot 1** : non testable, coûteuse, et une phrase inventée sur une personne est un risque ; les gabarits suffisent à l'esprit.
- **Relecture humaine avant publication** de chaque titre : tue « poser en 15 s » et la spontanéité du soir ; remplacée par filtre strict + relecture après coup de tous les titres.
- **Lancer dans une seule ville** (proposition initiale) : écartée par le fondateur au profit de cinq villes ; le coût est la densité (risque 2).
- **Seuil d'arrêt au 15 février** : écarté par le fondateur ; les indicateurs servent au pilotage, pas à une décision d'abandon.
- **Vérification d'identité par comparaison de visages ou pièce d'identité** : donnée biométrique, prestataire, friction ; disproportionné pour des tablées en lieu public.
- **Retirer la place en attente du décompte** (pour supprimer l'inférence de genre) : la personne protégée perdrait sa place au profit des suivants.
- **Nouveaux produits StoreKit** : délai de validation et migration des abonnés sans bénéfice.
- **`/v2` de toute l'API** : inutile, Plans n'est que des ajouts.

## Décisions du fondateur (7 décembre 2026)

Les points laissés ouverts dans la version proposée sont tranchés ; les recommandations de l'auteur sur les points 5 à 12 sont appliquées comme décisions.

1. **Villes** : lancement simultané à Paris, Lyon, Marseille, Bordeaux et Lille. Sa ville est gratuite ; les quatre autres avec Minimoa+.
2. **Quotas** : 1 plan posé par semaine en gratuit, 1 par jour avec Minimoa+, 2 plans rejoints par jour. À revoir à 30 jours. Minimoa+ offert aux ambassadeurs.
3. **Photo** : celle de l'inscription est la photo de profil, sans comparaison de visages. « C’est bien toi. » devient « C’est dans la boîte. »
4. **Pas de seuil d'arrêt** : la refonte va au bout ; les indicateurs pilotent.
5. **« Je préfère ne pas le dire »** : lecture stricte (une femme ou une personne non binaire seule face à elle attend aussi).
6. **Blocage dans une tablée confirmée** : qui bloque quitte la table, sauf qui a posé le plan.
7. **Minimoa à l'inscription** : **choisi** par la personne (Nino, Suzie, Gaston ou Pia, et son nom), modifiable dans Moi › Compte. Remplace « attribué » (fondateur, 7/12 au soir ; détail : Correction, C1 bis).
8. **Compte de revue d'Apple** : plans d'exemple dans son monde isolé (`review_world`), jamais vus d'un vrai compte, déclarés dans les notes de revue.
9. **Absences répétées** : mesurées seulement ; aucune sanction, et aucune règle future qui ne soit visible et dite.
10. **Fenêtres** : ce soir de 17 h à 23 h 30 ; week-end de 9 h à 23 h 30, posable dès le jeudi ; 90 min d'avance ; retrait d'un plan non confirmé à 60 min.
11. **Conservation** : titres et places gardés 24 mois au plus, et jamais au-delà du dernier compte de la tablée.
12. **Emoji dans les titres** : refusés.
13. **Feuille Minimoa+** : produits inchangés, deux prix à l'écran (annuel avec essai, mensuel), e-mail aux abonnés avant la sortie.

## Questions ouvertes

1. **Ambassadeurs** : qui, combien et dans quels quartiers d'amorçage pour chacune des cinq villes (proposition : 10 à 15 par ville, deux ou trois quartiers contigus). La validation des lieux commence par ces quartiers.
2. **Relecture du soir** : qui relit titres et lieux entre 16 h et 23 h à partir du 11 janvier.

## Correction du 7/12 : le minimoa au cœur (fondateur, 17 h 52 — prévaut)

> « Il ne faut pas perdre l'aspect de la carte principale de base où on peut s'occuper du minimoa, c'est l'aspect principal de l'app. On match les personnes sur leur personnalité et leur façon de faire. On leur pose des questions pour les connaître quotidiennement (les mêmes questions pour tout le monde) et comment ils s'occupent du minimoa. »

Choix du fondateur : **quatre onglets Minimoa · Quartier · Chats · Moi**, l'onglet Minimoa en accueil (carte du minimoa et soins, séance du jour, aperçu « Ce soir · 5 plans » vers le Quartier) ; **séance quotidienne de 5 questions, les mêmes pour tout le monde**. Tout le reste de cet ADR tient : modèle de plan, sécurité (§1), modération (§5), `Audience` (§6), lieux (§7), photos (§9), Minimoa+ (§13).

Boucle : s'occuper de son minimoa + séance du jour → il te connaît → il te tend le bon plan et compose la tablée → tu sors → tu reviens.

### C1. Ce qui revient, ce qui reste supprimé

| Sujet | Décision |
|---|---|
| Onglet `(tabs)/pet` | **Gardé, en accueil.** `HomePanel`, `PetStage`, `CareBar`, `usePetPlay`, `usePetSleep` restent. Le minimoa et la garde-robe ne passent plus dans Moi. |
| Soins (`care.ts`, `POST /v1/pet/care`) | **Gardés**, jamais obligatoires : aucun droit n'en dépend (ni poser, ni rejoindre, ni être mis en avant). Pas de bouderie, pas de notification de besoin. |
| Séance du jour | **Gardée, commune** (C2). L'écran `chemin/seance` est repris et branché sur les nouvelles routes. |
| Les 5 questions de l'inscription (`taste_answers`) | **Gardées** : « ta première séance ». |
| Chemin visuel (`CheminPath`, `CheminStepRow`, `homeSteps`, `chemin/fin`, `/v1/chemin` côté app) | **Supprimé de l'app.** Pas de progression personnelle quand la séance est la même pour tous. |
| Série | **Gardée, sobre** (fondateur, 7/12 au soir ; C1 bis) : la puce de `StreakLine` reste, elle ouvre une feuille. Supprimés de l'app : l'écran `pet/serie`, gels, paliers en plein écran, `streak_in_danger`, objets de série, série d'un lien. Les builds « Plans » n'écrivent plus `ritual_states`. |
| Niveaux, évolution, types de minimoa, séance bonus, « question du jour » facultative | **Supprimés.** Reste `knowsLevelOf` en une phrase (« Nino te connaît bien »), sans chiffre. |
| Jauges (besoins chiffrés, caractère, 5 axes) | **Jamais à l'écran.** Les besoins restent calculés (ils disent si un soin est disponible et la puce d'humeur). |

Conformité 2.5.19 : rien n'est masqué. Ce qui est supprimé sort du binaire ; les signaux qui servent à composer sont **documentés dans l'app** (Moi › « Ce que Nino sait de toi ») et dans la politique de confidentialité.

### C1 bis. Décisions du fondateur (7/12 au soir)

1. **Promesse et sous-titre validés** : « Prends soin de ton minimoa. Ce soir, il te met à la bonne table. » / « Ton minimoa te sort ce soir ».
2. **Le minimoa est choisi à l'inscription** : Nino, Suzie, Gaston ou Pia, puis son nom (prérempli par le nom de l'espèce). L'écran existant `(onboarding)/craft` (`useDraft` : espèce + nom) est **gardé** et aligné sur la planche `V7-Minimoa` ; il passe juste après l'écran d'accueil, avant les 5 questions. Le contrat ne bouge pas : `OnboardBody.pet` est déjà obligatoire. Le tirage de l'espèce par l'app et la mention de §2 (« un minimoa attribué ») sont retirés.
3. **La série est gardée, sobre.**
   - **Ce qui compte pour un jour** : la séance du jour terminée (les 5 questions répondues ou passées). Un soin seul ne compte pas : une règle, une phrase (« Ta séance du jour la fait grandir. »).
   - **Sans perte affichée** : un jour manqué ne casse rien (il ne compte pas, c'est tout) ; après deux jours manqués de suite, la série repart de 1 à la séance suivante. Aucun écran, aucun message, aucune notification ne le dit. La puce s'affiche à partir de 2 jours.
   - **Sans bruit ni vente** : pas de palier fêté, pas de gel (ni gratuit ni Minimoa+), pas d'objet de garde-robe, pas de record.
   - **Jamais dans le matching** : la série n'entre ni dans `pairAffinity`, ni dans `rankPlans`, ni dans `why`, ni dans l'histoire ; elle n'est montrée à personne d'autre. (Le trait `rythme` de C3 vient des soins, pas de la série, et suit ses propres règles.) Test : changer la série ne change aucun score ni aucune phrase.
   - **Technique** : `packages/domain/src/seance/streak.ts`, pur : `seanceStreak(prev, day) → { current, lastDay }` (jour suivant ou surlendemain : + 1 ; au-delà : 1 ; même jour : inchangé). Table neuve `seance_streaks` (`user_id` clé, cascade ; `current` int ; `last_day` date ; `updated_at`), dans la migration `seance_commune`, écrite par `AnswerDailySeance`. `GET /v1/seance` et sa réponse rendent `streak: { current, week }` (`week` : 7 booléens, lundi → dimanche, lus dans `seance_answers`). `ritual_states` reste aux anciennes builds, avec leurs règles.

### C2. La séance du jour commune (`packages/domain/src/seance/daily.ts`, pur)

- **Source** : le catalogue existant (`chemin_units`, `chemin_steps`, `chemin_questions`, statut `live`, garde-fou `questionWarnings`, 5 langues, administration `Chemin.tsx`). Il contient 65 univers en ligne : les 6 de départ (2 étapes chacun, `seed/catalogue.ts`) et 59 univers écrits d'un bloc (10 étapes chacun, `seed/packs/`, `SEED_PACKS`, semés au démarrage par `insertMissingQuestions`), soit **602 étapes de 5 questions, 3 010 questions**, chaque étape avec son titre. **Il n'est plus promis à la suppression** (lot 5 amendé).
- **Règle** : `seanceOfDay(steps, dayNumber)` rend l'étape `steps[dayNumber mod steps.length]`, `steps` = étapes en ligne ayant 5 questions servables en `choice` ou `slider`, triées par **(position de l'étape dans son univers, position de l'univers)** : la 1re étape de chacun des 65 univers dans l'ordre du catalogue, puis la 2e de chacun, puis les étapes 3 à 10 des 59 univers qui en ont. On change donc d'univers chaque jour (l'ordre des univers est déjà écrit pour varier les thèmes). Les questions d'une étape gardent leur ordre. `dayNumber` = nombre de jours depuis `SEANCE_EPOCH` (constante), jour de Paris (`dayOf`, comme le reste de l'app ; les cinq villes y sont). Même étape, mêmes questions, même ordre pour tout le monde. Ni horloge ni aléa : le jour est un paramètre.
- **Gel** : la séance d'un jour est écrite la veille dans `daily_seances` (ou à la première lecture) et ne change plus, même si le catalogue est modifié dans la journée. L'administration voit les 7 jours à venir et peut échanger deux jours non commencés.
- **Durée** : 602 jours sans redite. Après la dernière étape, on reprend à la première ; une nouvelle réponse remplace alors l'ancienne dans le calcul. Un univers ou une étape ajoutés plus tard prennent leur place dans le tri pour les jours non encore gelés ; `SEANCE_EPOCH` ne bouge pas.
- **Passer** : chaque question peut être passée (`skipped`). Une question passée ne compte pour rien. La séance est faite quand les 5 ont une réponse ou un « je passe ».
- **Quota** : une séance par jour, pour tous, avec ou sans Minimoa+. Pas de bonus.
- Chaque réponse alimente toujours la vision (`VisionSignals.record`, source `daily`) : « Ta personne du jour » marche sans changement.
- **Fin de séance (fondateur, 9/12, « le cœur historique »)** : `SeanceResult.people` (ajout) porte « Ta personne du jour » en plus du plan : une, ou trois avec Minimoa+ (`entitlements.peopleOfDay`), parmi les présentations du jour (`ListEncounters`, Audience : bloqués, suspendus, discrets, déjà liés exclus) qui ont répondu comme moi à la séance commune du jour ; même règle et même forme que Ton chemin (`PersonOfDayService`, `CheminPerson`, vignette très floue, jamais leurs réponses) ; `peopleEmpty` dit honnêtement pourquoi personne. Le coucou (`POST /v1/encounters/wave`), l'acceptation, le lien et le chat à deux restent servis et notifiés aux builds « Plans » (test `personne-du-jour.e2e`).

### C3. Les signaux de soin (`packages/domain/src/plans/care-style.ts`, pur)

`careStyle(days, today)` lit 28 jours de `care_days` et rend quatre traits, ou `null` pour chacun tant qu'il y a moins de 7 jours avec un soin (« Nino ne sait pas encore ») :

| Trait | Valeurs | Règle |
|---|---|---|
| `rythme` | `quotidien`, `a_son_heure` | `quotidien` si 20 jours sur 28 ont au moins un soin |
| `geste` | `nourrir`, `jouer`, `sieste`, `calin`, `un_peu_de_tout` | le geste qui fait 40 % des gestes ou plus (égalité : ordre de `CARE_ACTIONS`), sinon `un_peu_de_tout` |
| `moment` | `matin` (avant 12 h), `journee` (12 h–18 h), `soir` (après 18 h), ou `null` | la tranche qui porte la moitié des gestes ou plus ; heure locale |
| `attention` | `devance`, `repond` | `devance` si 60 % des gestes Nourrir, Jouer, Sieste sont donnés alors que le besoin est encore à 50 ou plus |

Aucune heure exacte n'est gardée (tranches seulement), aucune durée d'écran, aucun jugement : il n'y a pas de valeur « néglige ».

### C4. Le matching (remplace §8, points 2 et 3)

**Affinité entre deux personnes** (`plans/affinity.ts`) : `pairAffinity(a, b) → { score: 0–100, facts }`, symétrique.
- **Réponses, 0 à 60** : `n` = questions des 30 dernières séances auxquelles les deux ont répondu (hors « je passe ») ; `k` = accords (même option ; deux curseurs à moins de 20). `n < 5` → 30 (neutre). Sinon `round(60 × k / n)`.
- **Soins, 0 à 40** : 10 par trait de C3 de même valeur ; 5 si l'un des deux est `null` ; 0 s'ils diffèrent.

**Mise en avant** (`plans/compose.ts`, `rankPlans(viewer, plans, day)`), score entier, constantes nommées :

| Terme | Points | Source |
|---|---|---|
| Goûts ↔ plan | 0 à 25 | les 5 réponses de l'inscription (verre ou activité ↔ type de lieu ; tôt ou tard ↔ heure ; « je lance » ou « j’écoute » ↔ ce qui manque à la tablée ; « par cœur » ↔ « je viens d’arriver » avec qui pose ; curiosité) |
| Tablée | 0 à 40 | moyenne de `pairAffinity` avec les places actives (qui pose compris), × 0,4 |
| Proximité | 10, 5, 0 | bande |
| Urgence | + 20, + 20 | plan à une personne de la confirmation ; personne protégée en attente et spectateur protégé |

Égalités : `unitFromSeed(viewer|plan|jour)`. Le premier est le plan tendu en fin de séance et sur le Quartier ; **tous les autres restent listés** (le score range, il n'exclut jamais). La tournée reste la trace réelle de cette mise en avant (`plan_showings`).

**Explication** (`why`) : la phrase du terme qui pèse le plus, tirée de `packages/content` et remplie par des faits vrais. Avant confirmation, jamais de prénom ni de réponse, seulement des comptes :
- réponses : « À cette table, on a répondu comme toi à 4 questions sur 5 aujourd’hui. » (une seule personne assise : « Qui pose ce plan a répondu comme toi à 4 questions sur 5 aujourd’hui. ») ;
- soins : « Deux personnes de cette table passent voir leur minimoa tous les jours. Comme toi. » ;
- goûts : « Celle qui pose ce plan connaît toutes les adresses. Toi, tu viens d’arriver. Ça devrait coller. »

**Histoire de la tablée** (`tableStory(seats)`, tablée confirmée seulement) : trois phrases au plus, **une par famille de faits**, dans cet ordre : complément (goûts), réponse commune (trait `tag` d'une option choisie par deux personnes au moins, la séance du jour d'abord), soin commun.
- « Camille connaît toutes les adresses. Toi, tu viens d’arriver. »
- « Sasha et toi, ce matin : plutôt un dîner à quatre qu’une grosse soirée. »
- « Léa et Tom nourrissent leur minimoa avant qu’il ait faim. Des gens prévoyants. » · « Vous êtes trois à passer voir votre minimoa tous les jours. Du monde fiable, a priori. » · « Malo et toi, vous vous occupez du vôtre le soir. Personne ne sera pressé. » · « Camille joue avec le sien plus qu’elle ne le nourrit. Toi aussi. Ça promet. »
- Version sans prénom pour la carte partagée : « Deux qui nourrissent leur minimoa avant qu’il ait faim. Des gens prévoyants. »

**Vie privée, règles testées** :
1. Une phrase ne naît que d'un fait **partagé** par au moins deux personnes de la tablée confirmée ; jamais la réponse d'une personne seule, jamais une réponse à une question passée.
2. `a_son_heure` et `repond` entrent dans le score mais ne sont **jamais** dits à autrui (liste `SPOKEN_CARE` : `quotidien`, `devance`, les gestes, les moments).
3. Ni le genre, ni l'âge, ni la position exacte n'entrent dans `pairAffinity`. Aucun trait n'est déduit au-delà de C3 et des `tag` du catalogue (qui interdit santé, religion, politique, orientation).
4. Rien n'est vendu, rien ne sert à une publicité, rien ne part chez un tiers ; pas d'IA dans le calcul.
5. La personne voit tout ce qui sert (`GET /v1/me/known`), modifie ses 5 goûts, et peut repartir de zéro (`DELETE /v1/me/known` : efface `seance_answers`, `care_days` et les observations de vision de source `daily`).
6. Dit à la première séance et dans Moi : « Nino s’en sert pour composer tes tablées. Il ne répète jamais tes réponses : il dit seulement ce que vous avez en commun. »

**Tests** (`plans.test.ts`, `seance.test.ts`) : même entrée, même sortie ; `pairAffinity(a, b) = pairAffinity(b, a)` ; un accord de plus ne baisse jamais le score ; profil vide = 30 + 20, jamais 0 ; deux `a_son_heure` valent autant que deux `quotidien` ; le genre ne change pas le score ; `rankPlans` rend tous les plans reçus ; `tableStory` ne cite aucun trait hors `SPOKEN_CARE`, aucune question passée, aucun fait porté par une seule personne ; `seanceOfDay` rend la même étape pour deux personnes, ne sert jamais deux jours de suite le même univers sur le catalogue de départ, couvre les 602 étapes une fois chacune avant de boucler ; table de `careStyle` (seuils 7, 20, 40 %, 50 %, 60 %).

**Mise en œuvre du lot 2 côté serveur (10/12)** : domaine `plans/care-style.ts` (`careStyle`, `SPOKEN_CARE`), `plans/affinity.ts` (`pairAffinity`, `todayAgreement`), `plans/compose.ts` (`planTerms` : goûts 5 × 5 — verre ou activité, tôt ou tard, ce qui manque à la tablée, « par cœur » ↔ « je viens d’arriver » avec qui pose, même curiosité que qui pose —, tablée = affinité moyenne × 0,4), `plans/story.ts` (`tableStoryFacts`). API : `PlanAffinities` (lecture en lot : 30 jours de réponses, 28 jours de soins, goûts) ; `why` dit le terme le plus lourd (réponses du jour à partir de 3 accords, puis soins `quotidien` ou `devance`, goûts, proximité ; jamais l'urgence « personne protégée ») ; `PlansHome.featured` = le premier de la mise en avant s'il a une phrase vraie (compté `featured` dans la tournée) ; `PlanDetail.story` pour une place confirmée d'un plan confirmé ; `GET`/`DELETE /v1/me/known`. « Aujourd’hui à Paris » (fait le 10/12) : la ville (l'une des cinq, rien de plus précis) est notée avec chaque réponse (`seance_answers.city`, migration additive `20261211100200_seance_city`, index partiel) ; `seance_answer_counts(jour, question, ville)` rend des comptes par option ; `SeanceResult.todayIn` donne la part réelle, arrondie vers le bas, pour la première de mes réponses à choix qui atteint 50 réponses dans la ville et 10 réponses pareilles (`seanceCityShare`) ; sinon rien. « Le mot le plus écrit » (carte 4 de `V7-Recap`) : **non fait, décision du 10/12** : aucun comptage de mots des chats éphémères (le chat s'efface le lendemain à midi ; on n'en garde aucune trace, même agrégée). La carte sort du récap. `plan_featured` (fait le 10/12) : `PlanFeaturedJobs.runDue` (une ligne dans `tick/jobs.ts`), de 17 h à 20 h, heure de Paris (les cinq villes) ; personnes ayant un appareil d'une build « Plans » (`pageUsersWithBuild`) ; chaque personne examinée une fois par jour (clé `plan_featured:<jour>` réservée avant de décider, `lifecycle_messages`) ; rien si la séance du jour est faite, si j'ai déjà une place ce soir, ou s'il n'y a aucun plan ce soir dans ma ville ; sinon le premier de la mise en avant, compté dans la tournée (`featured`, `pushed_at`). Priorité `ritual`, une fois par jour, fenêtre 17 h – 20 h, réglage « Les plans du quartier » (`planFeatured`) ; le push mène à la séance (le plan est tendu à la fin). La « question du jour » est sortie du lot (C6).

### C5. Architecture : ce qui change

**Domaine.** Nouveau `packages/domain/src/seance/` (`daily.ts`). Dans `plans/` : `care-style.ts`, `affinity.ts`, et `compose.ts` selon C4. `care.ts` ne change pas. `chemin/` reste pour les anciennes builds ; `revelationOf` et `knowsLevelOf` sont réutilisés.

**Tables** (migration additive `20261209100000_seance_commune.sql`, tables neuves, RLS sans politique) :

| Table | Colonnes | Rôle, conservation |
|---|---|---|
| `daily_seances` | `day` (clé), `step_id`, `question_ids text[]`, `created_at` | la séance gelée de chaque jour |
| `seance_answers` | `user_id` (cascade), `day`, `question_id`, `option_id` nul, `value` smallint nul, `skipped` bool défaut faux, `axis`, `signal`, `answered_at` ; clé `(user_id, day, question_id)` ; index `(day, question_id)` | réponses aux séances communes ; **effacées après 90 jours** (le profil de vision ne garde que des moyennes par axe) |
| `care_days` | `user_id` (cascade), `day`, `feed`, `play`, `nap`, `cuddle`, `morning`, `daytime`, `evening`, `ahead` (smallint, défaut 0) ; clé `(user_id, day)` | un compte par jour, écrit par le cas d'usage du soin (toutes builds) ; **effacé après 35 jours** |

Qui range quoi :
- `taste_answers` (lot 0, inchangée) : les **5 goûts de sortie** de l'inscription, une ligne par question, modifiables dans Moi. La source `daily` n'est plus écrite (la contrainte reste : pas de migration destructive).
- `seance_answers` : les réponses des builds « Plans » aux séances communes.
- `chemin_sessions`, `chemin_answers`, `chemin_progress` : les réponses du chemin personnel des **anciennes builds**, seules à y écrire ; retirées à la phase « contract ». On n'y écrit pas les séances communes : on ne lie pas le neuf à des tables promises à la suppression (même raison que pour `groups`).
- `pet_events` : inchangée (historique du caractère) ; elle n'a ni tranche horaire ni niveau du besoin, d'où `care_days`.

**Contrat** (par ajout, `packages/contract/src/v7/seance.ts` ; les formes de question et d'option du chemin sont réutilisées, pas recopiées) :

| Route | Rôle |
|---|---|
| `GET /v1/seance` | `{ day, state: todo | done, title, questions[5], mascot }` |
| `POST /v1/seance/reponses` `{ day, answers[5] : { questionId, optionId? , value? , skipped? } }` | idempotent ; rend `learned` (phrase de `revelationOf`), `tonight` (`{ plan: PlanCardZ, why, others }` ou `null`), `mine` (mon plan confirmé de ce soir, s'il existe) |
| `GET` · `DELETE /v1/me/known` | ce que le minimoa sait (goûts, traits des séances, `careStyle`) · repartir de zéro |

`GET`/`POST /v1/tastes` ne sert plus que les 5 goûts. `Me.plans` gagne `seance: { day, state }`. `PlanDetailZ.why` et `story` ne changent pas de forme.

**API.** Module `modules/seance/` (`GetDailySeance`, `AnswerDailySeance`, `SeanceJobs`), port de lecture sur le contenu du chemin ; `modules/pets` écrit `care_days` dans le cas d'usage du soin ; `ListPlans` charge en lot les réponses et `care_days` des places actives. `SeanceJobs.runDue(now)` (une ligne dans `tick/jobs.ts`, idempotent) : écrit la séance du lendemain, efface `seance_answers` de plus de 90 jours et `care_days` de plus de 35 jours.

**Notifications** (amende §10) : le rappel de la séance n'est plus retiré pour les builds « Plans » : type existant `daily_challenge`, variante `step: 'seance'`, « Les 5 questions du jour sont là. » / « Les mêmes pour tout le monde. 2 minutes. », priorité `ritual`, rien si la séance est faite. `plan_featured` (lot 2) ne part que si la séance du jour n'a pas été faite à 17 h : au plus une relance « rituel » par jour. Restent retirés : série (aucune notification, même gardée à l'écran), besoins du minimoa, premiers pas liés au chemin.

**Suppression dans l'app** (amende §12) : on ne supprime plus `(tabs)/pet`, les soins ni `chemin/seance`. On ne supprime plus `craft` (choix du minimoa). On supprime : le chemin visuel, `chemin/fin`, `pet/serie` (remplacé par une feuille), niveaux, bonus, `vision`, `ta-vision`, `pret`, `mots`. `i18n-check` : « séance », « soin », « nourrir », « jours d’affilée » sortent de la liste `FORBIDDEN` ; « chemin », « univers », « étape », « niveau », « gel », « palier » y restent.

**Anciennes builds** : rien ne change pour elles (chemin personnel, série, routes actuelles).

### C6. Lots : ce qui change

| Lot | Changement |
|---|---|
| **0 · Socle** (livré, `b4af071`) | Rien à défaire. `taste_answers` reste. À ajouter avant le 13 déc. : migration `seance_commune`, `seance/daily.ts`, contrat `v7/seance.ts`, dépôts mémoire. |
| **1 · La soirée type** | **Quatre onglets**, accueil Minimoa (panneau et soins existants, carte « Séance du jour », aperçu « Ce soir »), séance commune de bout en bout, fin de séance qui tend un plan (lot 1 : classé sur goûts, proximité et urgence seulement), écriture de `care_days` dès le premier jour, rappel de la séance, **choix du minimoa à l'inscription**, **série sobre** (puce et feuille, `seance_streaks`). **On ne supprime plus** l'accueil, les soins ni `craft` ; on supprime toujours chemin visuel, niveaux, gels, paliers. Critères en plus : deux comptes reçoivent la même séance le même jour (test e2e) ; la fin de séance mène à « J’en suis » en une touche ; aucune jauge à l'écran ; la série ne change aucun score (test). |
| **2 · Le minimoa travaille** | `careStyle`, `pairAffinity`, terme « Tablée » dans `rankPlans`, phrases de réponses et de soin dans `why` et dans l'histoire, Moi › « Ce que Nino sait de toi » avec « Repartir de zéro », ligne « Aujourd’hui à Paris » en fin de séance (part réelle d'une réponse, par ville, à partir de 50 réponses). La « question du jour » sort du lot. |
| **3** | Widget : séance du jour puis « Ce soir ». Le reste inchangé. |
| **5 · Contract** | Le catalogue (`chemin_units`, `chemin_steps`, `chemin_questions`, `chemin_scenes`) et sa vue d'administration **restent** ; seuls partent `chemin_sessions`, `chemin_answers`, `chemin_progress` et les routes du chemin personnel. |

Ordre de coupe du lot 1, complété (jamais dans la sécurité) : week-end, liste en plus de la carte, partage du plan, puis le plan tendu en fin de séance (remplacé par la ligne « Ce soir · 5 plans »).

### C7. Conséquences et risques en plus

- **Positif** : l'accueil existe déjà en production (moins à défaire) ; le catalogue relu sert tel quel ; une séance commune donne des réponses comparables entre tous, donc une affinité simple et un sujet de conversation tout trouvé.
- **Trois choses sur l'accueil** (soins, séance, plans) contre « charge cognitive faible » : une seule action jaune à la fois (« Commencer », puis « J’en suis »), ni chemin, ni jauge ; la série tient en une puce.
- **Profondeur du catalogue** : aucun risque, 602 jours de séances existent déjà. Reste une relecture d'échantillon des 59 univers récents avant le 11 janvier (ton, garde-fou `questionWarnings`), puisque chaque étape sera désormais vue par tout le monde le même jour.
- **Profilage** (RGPD) : le calcul reste explicable, sans donnée sensible, effaçable ; la politique de confidentialité gagne un paragraphe « Comment ton minimoa compose les tablées » (signaux, durées de 90 et 35 jours, effacement).
- **Petite tablée** : avec une seule personne assise, le compte « 4 sur 5 » parle d'elle. Il ne dit ni quelles questions ni quelles réponses ; accepté, à surveiller.
- **Biais de conformité** : la part de la ville ne s'affiche qu'après la séance, jamais pendant.

### C8. Moment filmable

Le minimoa est un moment filmable en soi : **la séance du jour, de la gamelle au plan**. Un soin (il réagit), les 5 questions que toute la ville a reçues ce jour-là (il réagit à chaque réponse, `AnimatedMascot`), puis **il tend le plan de ce soir** (« Celui-là, il est pour toi. »). Répétable chaque jour par n'importe quel créateur, sans tablée ni autorisation de visage. Il passe en tête des moments de `DIRECTION-PLANS.md` et ouvre la première vidéo.

### C9. Questions ouvertes ajoutées

Aucune : promesse, choix du minimoa et série sont tranchés (C1 bis). Restent les questions 1 et 2 (ambassadeurs, relecture du soir).

### C10. Visages et Minimoa+ (fondateur, 9/12/2026, 12 h et 14 h — prévaut sur §6, §13 et la règle de §1.4 du cahier)

Décision : **Minimoa+ montre les visages avant la confirmation** (PLANS-MAQUETTE §9.14), en sachant qu'elle remplace la règle « visages nets seulement à la confirmation » et la promesse « Les visages ne s'achètent pas ». **Pas de garde-fou** : aucun réglage « rester floue ».

- **Portée** : les plans seulement. Un membre Minimoa+ reçoit la photo nette (URL signée de l'original, temporaire) de chaque place d'un plan qu'il voit (Quartier, cartes, fiche), **sans prénom ni identifiant** : le prénom reste réservé aux places confirmées du même plan. La carte des personnes, les présentations et les coucous ne changent pas (vignette très floue pour tous, décision 7 d'ADA 2027).
- **Ce qui ne change pas** : `Audience` décide toujours qui voit le plan (blocages, suspensions, « Entre filles », monde de revue) ; un plan invisible ne montre rien. Rejoindre reste gratuit dans sa ville ; aucune autre donnée ne s'achète (ni lieu avant confirmation, ni prénom, ni genre, ni raison d'une attente).
- **Code** : `Audience.tableFace` reçoit `viewerPlus` (`hasPlus` du profil qui regarde) et rend `clear` pour un membre Minimoa+. Compte gratuit : flou, et l'app propose « Voir les visages » vers Minimoa+.
- **Restriction (revue de sécurité globale, 9/12, décision du fondateur)** : Minimoa+ ne rend nette **qu'une place déjà `confirmed`** ; une place en attente (par exemple une femme seule face à des hommes, règle de §1) reste floue pour tout le monde, membres Minimoa+ compris : sinon Minimoa+ verrait le visage d'une personne protégée avant même qu'elle soit confirmée. Et **jamais la place de qui pose** : son prénom est public sur le plan, Minimoa+ y ajouterait le visage net, soit prénom et visage ensemble avant toute confirmation. Libellé de l'avantage (`perks.plan_faces`) : « Les visages des places confirmées, nets avant d’avoir ta place ». `GET /v1/plans` : limite de débit `read` (60 par minute et par personne) et cache d'une minute des affinités par personne pour cette route seulement (`PlanAffinities.loadCached`, qui regarde toujours relu). Code : `tableFace({ …, viewerPlus, seatIsHost })` rend `clear` pour Minimoa+ seulement si `seatConfirmed && !seatIsHost` (`seatIsHost` : rôle `host` ou `hostId` du plan) ; la route des visages relit la même règle. Tests : « jamais prénom et visage net ensemble avant confirmation », « une invitée seule en attente reste floue pour un membre Minimoa+ ». Politique de confidentialité alignée dans les cinq langues.
- **Honnêteté** : politique de confidentialité mise à jour dans les cinq langues le 10/12 (« Floue pour tous, sauf les membres Minimoa+ », photo de profil et « Ce que voient les autres »), avant le code ; l'écran de vérification de la photo (V7-Verif) le dit avant la prise de vue ; la feuille Minimoa+ ne dit plus « Les visages ne s'achètent pas ».

**Ajouts du 10/12 (revue de sécurité)** :
- Bloquer depuis une tablée (par la clé opaque d'une place) archive aussi un lien existant avec cette personne : c'est inhérent au blocage (accepté). La personne bloquée n'est jamais nommée ; « Personnes bloquées » montre « Une personne du plan … » et permet de débloquer.
- Visages des plans : aucune réponse ne contient une adresse du stockage (elle porte l'identifiant de la personne). Les images passent par `GET /v1/plans/:id/faces/:seatKey`, adresse signée pour celui qui regarde et brève (5 à 10 min), droit recalculé à chaque lecture (Audience, `tableFace`) ; net seulement pour une photo contrôlée (`avatar_checked_at` posé, aucune photo en attente).
- Au lendemain, Minimoa+ ne change rien : nets entre places confirmées jusqu'à l'effacement du chat, puis flous.
- Écran du lendemain : prénoms et identifiants des places confirmées seulement tant qu'il est proposé (du début du plan au 7e jour après le plan, 10 h, heure du lieu : `PLAN_WINDOWS.afterOpenDays`) ; ensuite la liste est vide. Dit dans la politique de confidentialité (5 langues).
- Places non nommées (contre-revue du 10/12, option la plus protectrice) : pour une place qui n'est ni la sienne, ni celle de qui pose, ni une personne nommée, on ne montre que l'**espèce** du minimoa (nom vide, aucune tenue, forme et humeur neutres) ; la page publique d'un plan aussi. Le nom et la tenue d'un minimoa permettraient de suivre une personne d'un plan à l'autre. La vignette floue d'une place est propre au plan : ré-encodée par le serveur à partir de la photo, avec un recadrage léger et un bruit déterministes dérivés de la clé de la place, sans métadonnées ; deux plans ne donnent jamais les mêmes octets.
- Toute image servie par la route des visages, nette comprise, est ré-encodée (JPEG, 1024 px au plus, sans EXIF ni GPS). `ETag` calculé sur clé de place + échéance + net/flou, jamais sur le contenu. Paramètres `u`, `e`, `s` validés (sinon introuvable, jamais d'erreur serveur) ; une personne suspendue ne voit rien. Le chemin « tablée partagée » exige deux places confirmées et soit toutes deux actives, soit le plan terminé.
- Signalement depuis un plan sans clé de place : `userId` n'est retenu que pour une personne nommée pour le signaleur ; sinon il est ignoré et le signalement vise qui pose.



### C11. Lieux de toute la France, villes ouvertes par réglage (fondateur, 10/12/2026)

Décision : **« mapper toute la France »** : les lieux publics de toutes les communes sont importés d'OpenStreetMap,
toujours en `draft` et validés à la main ; **les plans restent ouverts dans les cinq villes au lancement**, et une ville
s'ouvre ensuite **sans code**, dans l'administration.

- **Données** : `places.city` est un identifiant de commune (slug, `saint-etienne`) au lieu des cinq valeurs ;
  `places.departement` (code INSEE). `zone_id` garde son format : quartier de la liste, sinon zone par code postal
  (`cp-38000`) ; `cell` inchangé. Migrations additives `20261212100000` (+ validation `…100050`).
- **Villes ouvertes** : table `open_cities` (identifiant, nom, département, centre, rayon, ouverte, qui et quand),
  migrations `20261212100100` (+ `…100150`) ; les cinq villes ouvertes par défaut. L'API la lit avec un cache d'une
  minute (`OpenCities`) ; le domaine reçoit la liste en paramètre (`openCityOfPoint`, `nearestOpenCity`,
  `legacyPlanCity`, `cityAreaOfPlaces`). Ville de la personne, autre ville (Minimoa+), aperçu (D8), hors zone, « Aujourd’hui
  à … » : tout lit cette liste. Un lieu appartient à une ville ouverte s'il est dans son cercle (une commune voisine en fait
  partie). Hors ville ouverte : « Minimoa n’est pas encore dans ta ville », comme avant.
- **Administration** : « Villes » (ouvrir, fermer, avec confirmation ; journal `city_open` / `city_close` ; une commune qui
  a des lieux validés s'ouvre en donnant son nom, centre et rayon tirés de ses lieux) ; « Lieux » filtre par ville ou par
  département et par type, compte par statut, valide par lot (sélection, ou « tous les <type> affichés », en rappelant
  « lieux publics »).
- **Versions** : les champs d'avant (`PlanCityZ`) restent limités aux cinq villes. Une build sous
  `APP_<PLATEFORME>_CITIES_BUILD` ne reçoit que les cinq villes (hors zone ailleurs) ; à partir de lui : `cityId`,
  `cityName`, `openCities`, `openCity` (aperçu), `PlansQuery.cityId`.
- **Proposer un lieu** dans une ville ouverte hors des quartiers de la liste : zone par code postal (`PlaceProposalBody.postcode`, ajout ; du département de la ville), contrôle anti-domicile inchangé ; le département est écrit (`20261212100200`).
- **Import** : `places:import --dept <code>` ou `--all` (101 départements, pause entre les appels Overpass, reprise),
  un fichier SQL rejouable par département. Mention ODbL inchangée.
