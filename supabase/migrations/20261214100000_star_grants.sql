-- Les étoiles (W-B5b, W-GardeRobe, W-Soin) : une ligne par gain, clé idempotente par personne. Le total d'une personne
-- est la somme de ses lignes (`Me.stars`). Clés : `care:<geste>:<jour>` (+10, une fois par geste et par jour),
-- `seance:<jour>:<question>` (+3, réponse du jour non passée), `test:<passage>:<question>` (+3, réponse au test de
-- vision ; `passage` = instant ISO du test). La reprise de l'historique (`StarsJobs`) écrit les mêmes clés : jamais
-- de double comptage. Les étoiles ne s'achètent pas, ne se dépensent pas et ne débloquent rien.
--
-- Sûre sur une base peuplée : une table nouvelle, vide, sans verrou sur les autres. Suppression du compte : cascade.

set local lock_timeout = '5s';

create table if not exists public.star_grants (
  user_id uuid not null references public.profiles (id) on delete cascade,
  key text not null,
  stars int not null check (stars > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Écrit et lu par l'API seule (clé service) : RLS sans politique.
alter table public.star_grants enable row level security;
