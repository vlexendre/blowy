-- Plans (V7-Securite) : bloquer quelqu'un d'une tablée encore floue, sans que son identité soit révélée. Un tel
-- blocage n'apparaît pas dans « Personnes bloquées » (la liste donnerait son prénom).
--
-- Sûre sur une base peuplée : colonne non nulle à défaut constant (aucune réécriture de la table).

set local lock_timeout = '5s';

alter table public.blocks add column if not exists via_plan boolean not null default false;
comment on column public.blocks.via_plan is
  'Blocage fait depuis une tablée par la clé opaque d''une place (identité jamais révélée) : absent de la liste des personnes bloquées.';
