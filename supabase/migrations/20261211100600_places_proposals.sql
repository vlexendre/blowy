-- Lieux (ADR 0001 §7, lot 3) : « Proposer un lieu » depuis l'app (source `suggestion`, toujours `draft`, relu à la main
-- dans l'administration), et la vue « Lieux » par ville.
-- - `proposed_by` : qui a proposé (limite par jour, jamais montré à l'équipe sous forme de prénom) ; clé étrangère
--   posée `not valid` (validée par la migration suivante), effacée avec le compte ;
-- - `note` : un mot de la personne (« sur la place, à côté de la fontaine »), 200 caractères au plus ;
-- - index par ville et statut (la vue « Lieux » liste une ville).
--
-- Sûre sur une base peuplée : colonnes nulles sans défaut ; `places` est récente.

set local lock_timeout = '5s';

alter table public.places add column if not exists proposed_by uuid;
alter table public.places add column if not exists note text;
alter table public.places drop constraint if exists places_note_len;
alter table public.places add constraint places_note_len check (note is null or char_length(note) <= 200) not valid;
alter table public.places drop constraint if exists places_proposed_by_fkey;
alter table public.places
  add constraint places_proposed_by_fkey foreign key (proposed_by) references public.profiles (id) on delete set null not valid;

create index if not exists places_city_status_idx on public.places (city, status, created_at);
create index if not exists places_proposed_by_idx on public.places (proposed_by, created_at) where proposed_by is not null;
