-- « Tu parles » (V7-Toi, demande D7) : langues parlées, codes ISO 639-1 (deux lettres), six au plus, choisies par la
-- personne ; montrées à elle seule pour l'instant. L'API valide le format et le nombre.
--
-- Sûre sur une base peuplée : colonne non nulle avec un défaut constant (aucune réécriture de la table depuis
-- PostgreSQL 11) ; contrainte posée `not valid` puis validée par la migration suivante.

set local lock_timeout = '5s';

alter table public.profiles add column if not exists languages text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_languages_max;
alter table public.profiles add constraint profiles_languages_max check (cardinality(languages) <= 6) not valid;
