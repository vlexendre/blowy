-- Plans (ADR 0001 §9, V7-Verif) : la photo envoyée par une build « Plans » (prise sur le moment) en attente de
-- contrôle quand l'IA n'a pas pu la lire à l'envoi ; le minuteur de modération pose `selfie_verified_at` au verdict
-- `ok` si la photo de profil est toujours celle-ci.
--
-- Sûre sur une base peuplée : colonne nulle, sans défaut (aucune réécriture).

set local lock_timeout = '5s';

alter table public.profiles add column if not exists selfie_pending_path text;
comment on column public.profiles.selfie_pending_path is
  'Chemin de la photo envoyée par une build « Plans » et pas encore contrôlée ; null une fois contrôlée ou remplacée.';
