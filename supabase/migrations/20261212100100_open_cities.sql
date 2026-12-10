-- Villes ouvertes (fondateur, 10/12) : les plans sont ouverts ville par ville, par réglage dans l'administration, sans
-- code. Une ligne par ville connue : centre et rayon (recherche des plans), ouverte ou non, qui l'a ouverte et quand.
-- Les cinq villes de lancement sont ouvertes par défaut. L'API lit la liste (cache court) ; l'app ne la lit jamais.
-- Journal : actions `city_open` et `city_close` (contrainte élargie `not valid`, validée par la migration suivante).
--
-- Sûre sur une base peuplée : table neuve, RLS activée sans politique ; contrainte élargie.

set local lock_timeout = '5s';

create table if not exists public.open_cities (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 60),
  name text not null check (char_length(name) between 1 and 80),
  departement text not null check (departement ~ '^(0[1-9]|1[0-9]|2[1-9]|[3-8][0-9]|9[0-5]|2A|2B|97[1-6])$'),
  center_lat double precision not null check (center_lat between -90 and 90),
  center_lng double precision not null check (center_lng between -180 and 180),
  radius_km double precision not null check (radius_km between 1 and 30),
  open boolean not null default false,
  opened_at timestamptz,
  opened_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.open_cities enable row level security;

insert into public.open_cities (id, name, departement, center_lat, center_lng, radius_km, open, opened_at, opened_by)
values
  ('paris', 'Paris', '75', 48.8566, 2.3522, 9, true, now(), 'lancement'),
  ('lyon', 'Lyon', '69', 45.764, 4.8357, 8, true, now(), 'lancement'),
  ('marseille', 'Marseille', '13', 43.2965, 5.3698, 12, true, now(), 'lancement'),
  ('bordeaux', 'Bordeaux', '33', 44.8378, -0.5792, 8, true, now(), 'lancement'),
  ('lille', 'Lille', '59', 50.6292, 3.0573, 8, true, now(), 'lancement')
on conflict (id) do nothing;

alter table public.admin_audit_log drop constraint if exists admin_audit_log_action_check;
alter table public.admin_audit_log
  add constraint admin_audit_log_action_check
  check (action in ('warn', 'suspend', 'delete', 'dismiss', 'lift', 'plan_title_ok', 'plan_title_remove', 'place_list', 'place_retire', 'place_edit', 'city_open', 'city_close')) not valid;

-- Villes qui ont des lieux (villes à ouvrir, vue « Villes » de l'administration) : par commune, le département le plus
-- fréquent et le nombre de lieux validés et à relire. Lecture seule, réservée à `service_role`.
create or replace function public.places_city_counts(p_limit integer)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(t order by t.listed desc, t.draft desc, t.city), '[]'::jsonb)
  from (
    select p.city,
           mode() within group (order by p.departement) as departement,
           count(*) filter (where p.status = 'listed') as listed,
           count(*) filter (where p.status = 'draft') as draft
    from public.places p
    group by p.city
    order by 3 desc, 4 desc, 1
    limit greatest(p_limit, 0)
  ) t;
$$;
revoke all on function public.places_city_counts(integer) from public, anon, authenticated;
grant execute on function public.places_city_counts(integer) to service_role;
