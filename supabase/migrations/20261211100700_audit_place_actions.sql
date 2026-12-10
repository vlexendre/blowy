-- Journal de l'équipe (ADR 0001 §7) : les décisions sur les lieux ont leurs actions propres, `place_list` (valider),
-- `place_retire` (refuser), `place_edit` (corriger). Phase « expand » : la contrainte s'élargit (les anciennes valeurs
-- restent permises et lisibles), posée `not valid`, validée par la migration suivante.

set local lock_timeout = '5s';

alter table public.admin_audit_log drop constraint if exists admin_audit_log_action_check;
alter table public.admin_audit_log
  add constraint admin_audit_log_action_check
  check (action in ('warn', 'suspend', 'delete', 'dismiss', 'lift', 'plan_title_ok', 'plan_title_remove', 'place_list', 'place_retire', 'place_edit')) not valid;
