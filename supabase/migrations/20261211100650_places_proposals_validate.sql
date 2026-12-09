-- Valide les contraintes posées `not valid` par 20261211100600_places_proposals.

alter table public.places validate constraint places_note_len;
alter table public.places validate constraint places_proposed_by_fkey;
