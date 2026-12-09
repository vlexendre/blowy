-- Plans (ADR 0001 §10) : les notifications des plans ne partent que vers un appareil dont l'app sait les lire (build
-- « Plans »). Le build est noté à chaque enregistrement de l'appareil (chaque ouverture de l'app) ; null : inconnu
-- (appareil enregistré avant cette colonne, ou app qui ne s'identifie pas), traité comme une ancienne build.
--
-- Sûre sur une base peuplée : colonne nulle, sans défaut (aucune réécriture).

set local lock_timeout = '5s';

alter table public.push_devices add column if not exists app_build integer;
comment on column public.push_devices.app_build is
  'Numéro de build de l''app au dernier enregistrement de l''appareil ; null si inconnu.';
