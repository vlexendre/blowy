-- Plans (ADR 0001 §5, 4) : l'équipe est alertée au-delà de 20 titres en attente ou de 2 h d'attente. Chaque titre
-- annoncé est marqué (`title_alerted_at`, réservé par une mise à jour conditionnelle) : deux minuteurs n'envoient pas
-- deux fois la même alerte, et une nouvelle alerte ne part que pour des titres pas encore annoncés.
--
-- Sûre sur une base peuplée : colonne nulle, sans défaut (aucune réécriture).

set local lock_timeout = '5s';

alter table public.plans add column if not exists title_alerted_at timestamptz;
comment on column public.plans.title_alerted_at is
  'Titre annoncé à l’équipe (alerte « Titres à relire ») ; null : pas encore.';
