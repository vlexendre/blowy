-- « Proposer un lieu » (ADR 0001 §7, revue globale M2) : la limite de trois propositions par jour sous verrou
-- consultatif par personne (deux envois simultanés ne la dépassent pas). L'API applique les autres règles
-- (anti-domicile, ville, texte) avant d'appeler la fonction.
--
-- Sûre sur une base peuplée : une fonction neuve, aucune table touchée.

set local lock_timeout = '5s';

create or replace function public.place_propose_checked(p_place jsonb, p_since timestamptz, p_max integer)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := (p_place ->> 'proposed_by')::uuid;
  v_count integer;
begin
  if v_user is null then
    raise exception 'place_propose_checked : proposed_by manquant' using errcode = 'check_violation';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('place-propose:' || v_user::text, 0));
  select count(*) into v_count from public.places where proposed_by = v_user and created_at >= p_since;
  if v_count >= p_max then
    return 'limit';
  end if;
  insert into public.places (id, zone_id, city, name, kind, street, lat, lng, cell, timezone, source, source_ref, status, proposed_by, note, created_at)
  values (
    (p_place ->> 'id')::uuid,
    p_place ->> 'zone_id',
    p_place ->> 'city',
    p_place ->> 'name',
    p_place ->> 'kind',
    p_place ->> 'street',
    (p_place ->> 'lat')::double precision,
    (p_place ->> 'lng')::double precision,
    p_place ->> 'cell',
    coalesce(p_place ->> 'timezone', 'Europe/Paris'),
    'suggestion',
    null,
    'draft',
    v_user,
    p_place ->> 'note',
    coalesce((p_place ->> 'created_at')::timestamptz, now())
  );
  return 'created';
end;
$$;
revoke all on function public.place_propose_checked(jsonb, timestamptz, integer) from public, anon, authenticated;
grant execute on function public.place_propose_checked(jsonb, timestamptz, integer) to service_role;
