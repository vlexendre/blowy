-- Conservation (ADR 0001 §11, « jamais au-delà du dernier compte de la tablée ») : supprime, par lots, les plans qui
-- n'ont plus ni qui pose (`host_id` nul : compte supprimé) ni aucune place (toutes effacées avec leurs comptes). Places,
-- chat, bonjours et tournée partent en cascade ; liens, signalements et blocages gardent leur ligne (`set null`).
-- Idempotente : un second appel ne trouve plus rien. Appelée par l'API seulement (`PlanJobs`).
--
-- Sûre sur une base peuplée : une fonction neuve, aucune table touchée. Lecture par `plans_host_idx` (host_id, …).

set local lock_timeout = '5s';

create or replace function public.plans_purge_orphans(p_limit integer)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
begin
  with doomed as (
    select p.id from public.plans p
    where p.host_id is null and not exists (select 1 from public.plan_seats s where s.plan_id = p.id)
    order by p.created_at
    limit greatest(p_limit, 0)
    for update skip locked
  )
  delete from public.plans p using doomed d where p.id = d.id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.plans_purge_orphans(integer) from public, anon, authenticated;
grant execute on function public.plans_purge_orphans(integer) to service_role;
