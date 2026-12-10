-- Signalements d'un plan clos par la file « Titres à relire » (ADR 0001 §5) : résolutions propres `plan_title_ok`
-- et `plan_title_remove` (motif consigné dans le journal). Phase « expand » : la contrainte s'élargit, `not valid`,
-- validée par la migration suivante ; les anciennes valeurs restent permises et lisibles.

set local lock_timeout = '5s';

alter table public.reports drop constraint if exists reports_resolution_check;
alter table public.reports
  add constraint reports_resolution_check
  check (resolution is null or resolution in ('warn', 'suspend', 'delete', 'dismiss', 'lift', 'plan_title_ok', 'plan_title_remove')) not valid;
