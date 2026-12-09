-- Plans (docs/adr/0001-plans.md §3) : écrire la tablée sans course entre deux gestes.
--
-- `plan_seats_confirm` : pose `confirmed_at` sur les places décidées par le domaine (`confirmTable`) seulement si la
-- tablée n'a pas bougé depuis la lecture (`seats_version`), et monte la version. `plan_seat_set` : départ ou retrait
-- d'une place, et la version monte avec. Les règles restent dans `packages/domain/src/plans` : ces fonctions ne
-- décident rien, elles écrivent à version égale.
--
-- Sûre sur une base peuplée : deux fonctions neuves, aucune table touchée.

set local lock_timeout = '5s';

create or replace function public.plan_seats_confirm(p_plan uuid, p_users uuid[], p_at timestamptz, p_version integer)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_version integer;
begin
  select seats_version into v_version from public.plans where id = p_plan for update;
  if not found or v_version is distinct from p_version then
    return false;
  end if;
  update public.plan_seats
    set status = 'confirmed', confirmed_at = coalesce(confirmed_at, p_at)
    where plan_id = p_plan and user_id = any (p_users) and status in ('pending', 'confirmed');
  update public.plans set seats_version = seats_version + 1 where id = p_plan;
  return true;
end;
$$;
revoke all on function public.plan_seats_confirm(uuid, uuid[], timestamptz, integer) from public, anon, authenticated;
grant execute on function public.plan_seats_confirm(uuid, uuid[], timestamptz, integer) to service_role;

create or replace function public.plan_seat_set(p_plan uuid, p_user uuid, p_status text, p_at timestamptz)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_status not in ('left', 'removed') then
    raise exception 'plan_seat_set : statut % refusé (départ ou retrait seulement)', p_status using errcode = 'check_violation';
  end if;
  perform 1 from public.plans where id = p_plan for update;
  if not found then
    return false;
  end if;
  update public.plan_seats set status = p_status, left_at = p_at
    where plan_id = p_plan and user_id = p_user and status in ('pending', 'confirmed');
  if not found then
    return false;
  end if;
  update public.plans set seats_version = seats_version + 1 where id = p_plan;
  return true;
end;
$$;
revoke all on function public.plan_seat_set(uuid, uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.plan_seat_set(uuid, uuid, text, timestamptz) to service_role;
