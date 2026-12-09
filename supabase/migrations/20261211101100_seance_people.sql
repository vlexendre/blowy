-- « Ta personne du jour » figée pour la journée (demande D11) : les personnes choisies à la fin de la séance commune,
-- relues par `GET /v1/seance` sans être recalculées (une même personne toute la journée, aucun coucou compté).
-- Effacée après 2 jours par le minuteur de la séance ; avec le compte (cascade). Jamais montrée à quiconque d'autre.
--
-- Sûre sur une base peuplée : table neuve, RLS activée sans politique (l'API seule y écrit et la lit).

set local lock_timeout = '5s';

create table if not exists public.seance_people (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  people uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists seance_people_day_idx on public.seance_people (day);
alter table public.seance_people enable row level security;
