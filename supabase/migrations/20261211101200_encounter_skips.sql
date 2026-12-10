-- « Pas cette fois » (personne du jour, présentations du jour) : une personne écartée pour la journée, sans rien dire à
-- l'autre et sans signal négatif (ni refus, ni effet sur l'appariement). Relue par `GET /v1/encounters` et la fin de
-- séance ; effacée après 2 jours par le minuteur (`RetentionJobs`) et avec l'un des deux comptes (cascade).
--
-- Sûre sur une base peuplée : table neuve, RLS activée sans politique (l'API seule y écrit et la lit).

set local lock_timeout = '5s';

create table if not exists public.encounter_skips (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  skipped_user uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, day, skipped_user)
);
create index if not exists encounter_skips_day_idx on public.encounter_skips (day);
create index if not exists encounter_skips_skipped_idx on public.encounter_skips (skipped_user);
alter table public.encounter_skips enable row level security;
