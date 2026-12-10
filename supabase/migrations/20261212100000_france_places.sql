-- Lieux de toute la France (fondateur, 10/12 : « mapper toute la France ») : un lieu peut appartenir à n'importe quelle
-- commune française. Phase « expand » :
-- - `places.city` : la liste des cinq villes devient un identifiant de commune générique (slug : `saint-etienne`) ; la
--   contrainte est remplacée par un format, posée `not valid`, validée par la migration suivante ;
-- - `places.departement` (code INSEE : `75`, `2A`, `974`), nulle pour les anciennes lignes puis remplie pour les cinq
--   villes ; format `not valid` ;
-- - index par département et statut (vue « Lieux » de l'administration). Sur une base peuplée, le créer d'abord
--   `concurrently` (docs/MISE-EN-DEV-V7.md) : la migration le trouve ensuite et ne fait rien.
-- `zone_id` garde son format (zones de la liste ou `cp-xxxxx`), `cell` aussi : un lieu hors des quartiers de la liste a
-- une zone par code postal.

set local lock_timeout = '5s';

alter table public.places drop constraint if exists places_city_check;
alter table public.places
  add constraint places_city_check check (city ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(city) <= 60) not valid;

alter table public.places add column if not exists departement text;
alter table public.places drop constraint if exists places_departement_check;
alter table public.places
  add constraint places_departement_check
  check (departement is null or departement ~ '^(0[1-9]|1[0-9]|2[1-9]|[3-8][0-9]|9[0-5]|2A|2B|97[1-6])$') not valid;

update public.places set departement = case city
    when 'paris' then '75' when 'lyon' then '69' when 'marseille' then '13' when 'bordeaux' then '33' when 'lille' then '59'
  end
where departement is null and city in ('paris', 'lyon', 'marseille', 'bordeaux', 'lille');

create index if not exists places_departement_status_idx on public.places (departement, status, created_at);
