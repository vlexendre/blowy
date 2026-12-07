-- Plans (docs/adr/0001-plans.md §3) : index des colonnes ajoutées par 20261208100000_plans sur des tables existantes.
-- Sans eux, supprimer un plan ou un message de plan (`on delete set null`, effacement du chat à midi) parcourt
-- `links` ou `reports` en entier ; et l'administration cherche les signalements d'un plan.
--
-- PROCÉDURE (comme docs/DEPLOIEMENT-V7.md §3) : une migration s'applique dans une transaction, où `concurrently` est
-- impossible ; un `create index` simple bloquerait les écritures sur `links` pendant sa construction. Donc, APRÈS
-- 20261208100000_plans et 20261208100100_plans_fk_validate (les colonnes doivent exister) et AVANT ce fichier,
-- depuis `psql` sur la connexion directe, chaque ligne hors transaction :
--
--   create index concurrently if not exists links_origin_plan_idx on public.links (origin_plan_id) where origin_plan_id is not null;
--   create index concurrently if not exists reports_plan_idx on public.reports (plan_id) where plan_id is not null;
--   create index concurrently if not exists reports_plan_message_idx on public.reports (plan_message_id) where plan_message_id is not null;
--   select indexrelid::regclass from pg_index where not indisvalid;  -- doit être vide ; sinon drop index concurrently et recommencer
--
-- Ce fichier trouve alors les index et ne fait rien. Oublié, il les crée quand même (colonnes neuves, toutes nulles :
-- index partiels vides, construction courte, mais verrou SHARE le temps du parcours de la table).

set local lock_timeout = '5s';

create index if not exists links_origin_plan_idx on public.links (origin_plan_id) where origin_plan_id is not null;
create index if not exists reports_plan_idx on public.reports (plan_id) where plan_id is not null;
create index if not exists reports_plan_message_idx on public.reports (plan_message_id) where plan_message_id is not null;
