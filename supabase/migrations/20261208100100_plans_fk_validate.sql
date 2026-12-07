-- Plans (docs/adr/0001-plans.md §3) : validation des clés étrangères posées NOT VALID sur des tables existantes par
-- 20261208100000_plans. `validate constraint` parcourt la table sans bloquer les écritures (verrou SHARE UPDATE
-- EXCLUSIVE) ; les colonnes sont neuves et nulles partout, la validation ne peut pas échouer.

set local lock_timeout = '5s';

alter table public.links validate constraint links_origin_plan_id_fkey;
alter table public.reports validate constraint reports_plan_id_fkey;
alter table public.reports validate constraint reports_plan_message_id_fkey;
