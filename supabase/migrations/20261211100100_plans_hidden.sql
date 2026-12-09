-- Plans (ADR 0001 §5, 5) : un plan signalé par deux personnes distinctes (titre, lieu) est masqué en attendant la
-- relecture ; « C’est bon » le rend visible, « Retirer » le retire. Qui pose et les places actives le voient toujours.
--
-- Sûre sur une base peuplée : colonne nulle, sans défaut (aucune réécriture).

set local lock_timeout = '5s';

alter table public.plans add column if not exists hidden_at timestamptz;
comment on column public.plans.hidden_at is
  'Masqué après deux signalements distincts (titre, lieu), en attendant la relecture ; null : visible.';
