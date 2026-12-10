-- Valide les contraintes posées par 20261212100000_france_places (lecture de la table, verrou léger).

set local lock_timeout = '5s';

alter table public.places validate constraint places_city_check;
alter table public.places validate constraint places_departement_check;
