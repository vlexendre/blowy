-- Carte des rencontres (décision du 16 déc. 2026) : chaque jour, cinq personnes de ta zone tirées au hasard montrent
-- leur photo nette sur ta carte, les autres restent floues. Seulement celles qui l'acceptent : « Ma photo nette sur la
-- carte » (réglage). Faux pour tous les comptes existants (leur photo a été envoyée avec la promesse du flou jusqu'au
-- bonjour) ; l'API le met à vrai à l'inscription, et chacun le change dans ses réglages.
--
-- Sûre sur une base peuplée : colonne non nulle avec un défaut constant (aucune réécriture de la table depuis
-- PostgreSQL 11), aucune contrainte.

set local lock_timeout = '5s';

alter table public.profiles add column if not exists map_photo boolean not null default false;
