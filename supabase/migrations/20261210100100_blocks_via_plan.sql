-- Plans (V7-Securite) : bloquer quelqu'un d'une tablée encore floue, sans que son identité soit révélée. Un tel
-- blocage reste levable : « Personnes bloquées » le montre sans prénom ni visage (« Une personne du plan … »), sous
-- une référence opaque (`ref`), jamais l'identifiant de la personne.
--
-- Sûre sur une base peuplée : colonnes nulles ou à défaut constant (aucune réécriture) ; clé étrangère posée `not valid`,
-- validée dans la migration suivante. Index `blocks_ref_uniq` (partiel, vide à la création) : sur une base peuplée, le
-- créer avant en `concurrently` (docs/MISE-EN-DEV-V7.md, étape 1) ; ce fichier le trouve alors et ne fait rien.

set local lock_timeout = '5s';

alter table public.blocks add column if not exists via_plan boolean not null default false;
alter table public.blocks add column if not exists via_plan_id uuid;
alter table public.blocks add column if not exists ref uuid;
alter table public.blocks drop constraint if exists blocks_via_plan_id_fkey;
alter table public.blocks
  add constraint blocks_via_plan_id_fkey foreign key (via_plan_id) references public.plans (id) on delete set null not valid;
create unique index if not exists blocks_ref_uniq on public.blocks (ref) where ref is not null;
comment on column public.blocks.via_plan is
  'Blocage fait depuis une tablée par la clé opaque d''une place : montré sans prénom ni visage dans la liste des bloqués.';
comment on column public.blocks.ref is 'Référence opaque d''un blocage fait depuis une tablée (pour le lever), jamais l''identifiant de la personne.';
