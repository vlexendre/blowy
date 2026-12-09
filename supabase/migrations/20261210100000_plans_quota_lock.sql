-- Plans (docs/adr/0001-plans.md §1, revue de sécurité du lot B) : quotas sans course entre deux gestes simultanés.
--
-- Les règles (un plan posé par semaine ou par jour, 2 plans par jour de plan, 2 h d'écart) restent dans
-- `packages/domain/src/plans` : l'API les applique à ce qu'elle a lu. Ces fonctions prennent un verrou consultatif
-- par personne (le temps de la transaction), vérifient que ce que l'API a lu n'a pas bougé (nombres de places actives
-- et de plans posés), puis écrivent. Si ça a bougé : `retry`, l'API relit et recommence.
--
-- Sûre sur une base peuplée : deux fonctions neuves, aucune table touchée.

set local lock_timeout = '5s';

create or replace function public.plan_seat_take_checked(p_plan uuid, p_user uuid, p_role text, p_expect_active integer)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_active integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('plan-user:' || p_user::text, 0));
  select count(*) into v_active from public.plan_seats where user_id = p_user and status in ('pending', 'confirmed');
  if v_active is distinct from p_expect_active then
    return 'retry';
  end if;
  return public.plan_seat_take(p_plan, p_user, p_role);
end;
$$;
revoke all on function public.plan_seat_take_checked(uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.plan_seat_take_checked(uuid, uuid, text, integer) to service_role;

create or replace function public.plan_create_checked(p_plan jsonb, p_since timestamptz, p_expect_posed integer, p_expect_active integer)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_host uuid := (p_plan ->> 'host_id')::uuid;
  v_posed integer;
  v_active integer;
  v_row public.plans%rowtype;
begin
  if v_host is null then
    raise exception 'plan_create_checked : host_id manquant' using errcode = 'check_violation';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('plan-user:' || v_host::text, 0));
  select count(*) into v_posed from public.plans where host_id = v_host and created_at >= p_since;
  select count(*) into v_active from public.plan_seats where user_id = v_host and status in ('pending', 'confirmed');
  if v_posed is distinct from p_expect_posed or v_active is distinct from p_expect_active then
    return 'retry';
  end if;
  v_row := jsonb_populate_record(null::public.plans, p_plan);
  insert into public.plans select v_row.*;
  perform public.plan_seat_take(v_row.id, v_host, 'host');
  return 'created';
end;
$$;
revoke all on function public.plan_create_checked(jsonb, timestamptz, integer, integer) from public, anon, authenticated;
grant execute on function public.plan_create_checked(jsonb, timestamptz, integer, integer) to service_role;
