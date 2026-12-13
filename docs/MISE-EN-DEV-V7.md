# Mettre « Plans » en dev (V7, lots 0 à 3)

Ordre des opérations pour passer l'environnement **dev** (api-dev, admin-dev, base Supabase de dev) au serveur
« Plans » de la branche `v7-ecrans`. Rien n'est automatique : chaque étape se fait à la main, dans cet ordre. La
production suit plus tard le même chemin (voir `docs/DEPLOIEMENT-V7.md` pour la forme).

Rappels : aucune migration n'a encore été appliquée à une base distante ; toutes sont additives (`pnpm
migrations:check` : « rien de destructif ») et vérifiées en local (`check:schema` sur PostgreSQL 16).

## 0. Avant de commencer

- La branche `v7-ecrans` passe `pnpm typecheck && pnpm test` et `pnpm --filter @blowy/admin build`.
- Noter ce qui est déjà appliqué sur dev : `select version from supabase_migrations.schema_migrations order by 1;`
  (ou `supabase migration list`). La liste ci-dessous commence à `20261121130000_ligues.sql` : sauter ce qui est déjà là.
- Une sauvegarde de la base de dev (Supabase › Database › Backups) si elle contient des données utiles.

## 1. Index à créer avant, sans bloquer

Une migration s'applique dans une transaction, où `concurrently` est impossible. Pour les index posés sur des tables
**qui existent déjà et ont des lignes**, les créer d'abord depuis `psql` sur la connexion directe, une ligne à la fois,
hors transaction ; les migrations les trouveront ensuite et ne feront rien.

À faire **après** `20261208100000_plans` et `20261208100100_plans_fk_validate` (les colonnes doivent exister) et
**avant** `20261208100200_plans_indexes` :

```sql
create index concurrently if not exists links_origin_plan_idx on public.links (origin_plan_id) where origin_plan_id is not null;
create index concurrently if not exists reports_plan_idx on public.reports (plan_id) where plan_id is not null;
create index concurrently if not exists reports_plan_message_idx on public.reports (plan_message_id) where plan_message_id is not null;
```

À faire **avant** `20261210100100_blocks_via_plan` (colonne `ref` créée par cette migration : la lancer d'abord seule si
besoin, ou créer l'index juste après ; la table `blocks` est petite, le verrou est bref) :

```sql
create unique index concurrently if not exists blocks_ref_uniq on public.blocks (ref) where ref is not null;
```

Puis vérifier qu'aucun index n'est invalide :

```sql
select indexrelid::regclass from pg_index where not indisvalid;  -- doit être vide ; sinon drop index concurrently et recommencer
```

À faire **avant** `20261212100000_france_places` (colonne `departement` créée par cette migration : la lancer d'abord
seule si `places` est grande, puis créer l'index ; avec quelques milliers de lieux, le verrou est bref) :

```sql
create index concurrently if not exists places_departement_status_idx on public.places (departement, status, created_at);
```

Les autres index portent sur des tables neuves (vides au moment de la migration) : rien à préparer.

## 2. Migrations, dans cet ordre

| # | Fichier | Ce qu'elle fait |
|---|---|---|
| 1 | `20261121130000_ligues.sql` | ligues (anciennes builds), si pas déjà là |
| 2 | `20261208100000_plans.sql` | tables des plans (lieux, plans, places, chat, bonjours, tournée, goûts) ; colonnes nulles sur `profiles`, `links`, `reports` ; clés `not valid` |
| 3 | `20261208100100_plans_fk_validate.sql` | validation des clés étrangères |
| 4 | `20261208100200_plans_indexes.sql` | index sur `links` et `reports` (préparés à l'étape 1) |
| 5 | `20261209100000_seance_commune.sql` | séance du jour commune, réponses, soins par jour |
| 6 | `20261209100100_plans_table.sql` | fonctions de la tablée |
| 7 | `20261210100000_plans_quota_lock.sql` | pose et place sous verrou (quotas) |
| 8 | `20261210100100_blocks_via_plan.sql` | blocage depuis une tablée (`blocks.via_plan`, `ref`) ; clé `not valid` |
| 9 | `20261210100150_blocks_via_plan_validate.sql` | validation |
| 10 | `20261210100200_serie_sobre.sql` | série sobre, `care_day_add` |
| 11 | `20261210100300_selfie_pending.sql` | photo prise sur le moment en attente de contrôle |
| 12 | `20261211100000_push_devices_build.sql` | build de l'app noté par appareil (notifications des plans) |
| 13 | `20261211100100_plans_hidden.sql` | plan masqué après deux signalements |
| 14 | `20261211100200_seance_city.sql` | ville avec chaque réponse de séance, `seance_answer_counts` |
| 15 | `20261211100300_audit_plan_actions.sql` | journal : `plan_title_ok`, `plan_title_remove` (contrainte élargie `not valid`) |
| 16 | `20261211100350_audit_plan_actions_validate.sql` | validation |
| 17 | `20261211100400_plans_title_alert.sql` | alerte de l'équipe sur la file des titres |
| 18 | `20261211100500_reports_plan_resolution.sql` | signalements d'un plan clos par la file (contrainte élargie `not valid`) |
| 19 | `20261211100550_reports_plan_resolution_validate.sql` | validation |
| 20 | `20261211100600_places_proposals.sql` | « Proposer un lieu » (`places.proposed_by`, `note`), index par ville |
| 21 | `20261211100650_places_proposals_validate.sql` | validation |
| 22 | `20261211100700_audit_place_actions.sql` | journal : `place_list`, `place_retire`, `place_edit` (contrainte élargie `not valid`) |
| 23 | `20261211100750_audit_place_actions_validate.sql` | validation |
| 24 | `20261211100800_place_propose_checked.sql` | « Proposer un lieu » : la limite de trois par jour revérifiée sous verrou par personne (fonction `place_propose_checked`, réservée à `service_role`) ; aucune table touchée |
| 25 | `20261211100900_plans_purge_orphans.sql` | conservation : supprime par lots les plans sans qui pose ni aucune place (fonction `plans_purge_orphans`, réservée à `service_role`) ; aucune table touchée |
| 26 | `20261211101000_profiles_languages.sql` | « Tu parles » : `profiles.languages` (text[], défaut constant `{}`), six au plus (contrainte `not valid`) |
| 27 | `20261211101050_profiles_languages_validate.sql` | validation |
| 28 | `20261211101100_seance_people.sql` | « Ta personne du jour » figée pour la journée (`seance_people`, table neuve, RLS sans politique, effacée après 2 jours) |
| 29 | `20261211101200_encounter_skips.sql` | « Pas cette fois » : personne écartée des présentations du jour (`encounter_skips`, table neuve, RLS sans politique, effacée après 2 jours) |
| 30 | `20261212100000_france_places.sql` | lieux de toute la France : `places.city` devient un identifiant de commune (format, contrainte remplacée `not valid`), `places.departement` (format `not valid`, rempli pour les cinq villes), index par département (préparé à l'étape 1) |
| 31 | `20261212100050_france_places_validate.sql` | validation |
| 32 | `20261212100100_open_cities.sql` | villes ouvertes (`open_cities`, table neuve, RLS sans politique ; les cinq villes ouvertes) ; fonction `places_city_counts` ; journal `city_open`, `city_close` (contrainte élargie `not valid`) |
| 33 | `20261212100150_open_cities_validate.sql` | validation |
| 34 | `20261212100200_place_propose_departement.sql` | « Proposer un lieu » : la fonction `place_propose_checked` écrit aussi le département (même signature) |

Chaque migration pose `lock_timeout = '5s'` : si un verrou n'arrive pas, elle échoue sans rien appliquer ; la relancer.
Après la dernière : `PGHOST=… PGPORT=… PGUSER=postgres pnpm --filter @blowy/api check:schema` n'est **pas** prévu pour
une base distante (il crée une base de vérification) : vérifier plutôt `select count(*) from public.places;` et que
`pg_index` ne contient aucun index invalide.

## 3. Variables de l'API de dev (Railway, environnement `dev`)

| Variable | Valeur |
|---|---|
| `PLAN_SEAT_KEY_SECRET` | **à poser par le fondateur**, jamais en chat ; un secret propre au dev, au moins 32 caractères ; ne plus le changer ensuite (clés des places et adresses des visages changeraient) |
| `APP_IOS_PLANS_BUILD` | numéro du premier build de « Minimoa Dev » qui a Plans. Non posée : Plans reste coupé (routes introuvables, aucune notification des plans, pas de relance de 17 h) |
| `APP_ANDROID_PLANS_BUILD` | idem pour Android, si une build Android existe ; sinon ne rien poser |
| `ADMIN_EMAILS` | l'équipe : alertes de modération et « Titres à relire » |
| `ADMIN_URL` | `https://admin-dev.minimoa.app` (liens des e-mails d'alerte) |
| `AI_PROVIDER` et la clé de l'IA | **nécessaires pour Plans** : sans IA, une photo prise sur le moment reste « en attente », et personne ne peut poser ni s'asseoir (ADR §9). Plafond bas en dev |
| `PUSH_PROVIDER`, `EXPO_ACCESS_TOKEN` | `expo` pour recevoir les notifications des plans (sinon `off`) |
| `APP_LINK_SCHEME` | rien à poser : avec `BLOWY_ENV=staging`, l'API envoie `minimoa-dev://…` dans les notifications (le seul schéma de « Minimoa Dev ») ; la production garde `blowy://` |
| `INTERNAL_TICK_SECRET` | déjà là : le minuteur porte maintenant aussi les plans, la relance de 17 h, la séance et l'alerte des titres |

Aucune autre variable nouvelle côté API. `OVERPASS_URL` ne sert qu'au script d'import (facultative ; un ou plusieurs serveurs séparés par des virgules, trois serveurs publics essayés à tour de rôle par défaut, huit essais sur 429/5xx).

## 4. Déployer l'API puis l'administration

1. Pousser `v7-ecrans` sur `dev` (fusion relue) : Railway déploie l'API ; `GET https://api-dev.minimoa.app/health` →
   `{"ok":true,"env":"staging","images":"ok"}` (`images: failed` : sharp absent, aucune vignette floue ni visage).
2. Cloudflare Pages déploie `admin-dev` ; se connecter avec une adresse de `ADMIN_EMAILS` : menus « Titres à relire »,
   « Lieux », « Plans ».
3. Le minuteur (`POST /internal/tick`) doit tourner comme avant (toutes les quelques minutes).

## 5. Lieux : import OpenStreetMap, puis relecture

Sans lieu validé, personne ne peut poser de plan. L'import ne valide jamais rien : il écrit des lieux `draft`.

1. Depuis une machine qui accède à Overpass (pas depuis l'environnement des agents, où Overpass est bloqué) :
   ```
   pnpm --filter @blowy/api places:import paris --out places-import
   pnpm --filter @blowy/api places:import lyon --out places-import
   …  (marseille, bordeaux, lille)
   ```
   Chaque ville donne `<ville>.overpass.json` (la réponse brute), `<ville>.places.json` et `<ville>.places.sql`.
   Pour rejouer sans réseau : `--from places-import/<ville>.overpass.json`.
   **France entière** (10/12) : `places:import --dept 38` (un département) ou `places:import --all` (les 101, un par
   un, `--pause 30` secondes entre deux appels Overpass ; reprise : un département déjà téléchargé,
   `<dept>.overpass.json`, n'est pas redemandé). Sorties par département : `<dept>.places.json`, `<dept>.places.sql`
   (rejouable). Un lieu sans quartier de la liste ni code postal, ou sans commune, est écarté. Les lieux restent
   `draft` ; les plans ne s'ouvrent que dans les villes ouvertes (administration, « Villes »).
2. Relire les fichiers (types, noms, nombre par type affiché par le script ; rien de privé).
3. Appliquer d'abord à une base **locale** pour vérifier (`psql -f places-import/paris.places.sql`), puis à la base de
   dev depuis `psql`, une ville à la fois. Rejouable : un lieu déjà importé (`source, source_ref`) n'est pas touché.
4. Dans l'administration, « Lieux » : valider à la main, ville par ville, en commençant par les quartiers d'amorçage
   (ADR §7 : 150 lieux validés au moins par ville pour le lot 1). Valider demande de confirmer « lieu public » ; chaque
   décision va au journal (`place_list`, `place_retire`, `place_edit`).
5. Les lieux importés portent la mention « © les contributeurs d'OpenStreetMap » dans l'app (`attribution`) et dans
   les mentions légales (licence ODbL).

## 6. Vérifier de bout en bout (dev)

- Une build « Plans » de Minimoa Dev : inscription (5 questions, « Tu es », photo prise sur le moment), Quartier,
  poser un plan dans un lieu validé, s'asseoir depuis un second compte, confirmation, chat, lendemain.
- Notifications : confirmé, quelqu'un s'assoit, chat, « C'est comment ? » ; relance de 17 h si la séance n'est pas faite.
- Administration : un titre apparaît dans « Titres à relire » ; deux signalements masquent le plan ; « C'est bon »
  le rend visible et clôt ses signalements ; l'alerte part au-delà de 20 titres ou de 2 h.
- Une ancienne build : aucune route ni notification des plans (introuvable).
- Revue globale : un membre Minimoa+ voit floue une place en attente et la place de qui pose ; « Titres à relire »
  laisse ouverts les signalements d'une autre nature (harcèlement, mineur…) ; la conservation de 24 mois tourne avec
  le minuteur (étape « conservation (24 mois) » de `PlanJobs`, sans effet tant qu'aucun plan n'a 24 mois).

## 7. Ce qui attend une décision

- Visages nets de Minimoa+ limités aux plans : choix du fondateur. Tranché lors de la revue globale (9/12) : nets
  seulement pour les places déjà confirmées, jamais pour la place de qui pose (ADR C10).
- « Question du jour » : hors lot (ADR C6) ; « Le mot le plus écrit » : non fait (décidé).
