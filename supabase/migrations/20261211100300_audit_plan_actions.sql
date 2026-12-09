-- Journal de l'équipe (ADR 0001 §5, 4) : deux actions propres à la file « Titres à relire », `plan_title_ok`
-- (« C’est bon ») et `plan_title_remove` (« Retirer »), au lieu de réutiliser `dismiss` / `delete`.
-- Phase « expand » : la contrainte s'élargit (les anciennes valeurs restent permises et lisibles). Posée `not valid`
-- (pas de parcours de la table sous verrou), validée par la migration suivante.

set local lock_timeout = '5s';

alter table public.admin_audit_log drop constraint if exists admin_audit_log_action_check;
alter table public.admin_audit_log
  add constraint admin_audit_log_action_check
  check (action in ('warn', 'suspend', 'delete', 'dismiss', 'lift', 'plan_title_ok', 'plan_title_remove')) not valid;
