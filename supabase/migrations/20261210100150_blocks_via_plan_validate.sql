-- Valide la clé étrangère `blocks.via_plan_id` posée `not valid` (20261210100100) : lecture seule de la table, sans
-- verrou bloquant pour les écritures.

set local lock_timeout = '5s';

alter table public.blocks validate constraint blocks_via_plan_id_fkey;
