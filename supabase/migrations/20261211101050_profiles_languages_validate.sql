-- Validation de la contrainte posée par 20261211101000_profiles_languages (verrou léger, table lue une fois).

set local lock_timeout = '5s';

alter table public.profiles validate constraint profiles_languages_max;
