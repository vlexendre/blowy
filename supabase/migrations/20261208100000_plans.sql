-- Plans (docs/adr/0001-plans.md §3) : lieux de la liste, plans, places à la tablée, chat du plan, bonjours du
-- lendemain, tournée, réponses aux cinq questions.
--
-- Sûre sur une base peuplée, et à appliquer AVANT le nouveau code (l'API d'avant ignore tout ceci) :
-- - sept tables neuves (vides) : contraintes et index libres ;
-- - colonnes ajoutées nullables sur `profiles`, `links`, `reports` : changement de catalogue seulement, sans réécriture ;
-- - clés étrangères posées sur `links` et `reports` NOT VALID, validées par la migration suivante
--   (20261208100100_plans_fk_validate) : la validation ne bloque pas les écritures ;
-- - aucun index sur une table existante (ceux de `links` et `reports` : 20261208100200_plans_indexes, à préparer
--   en `concurrently`) ;
-- - `lock_timeout` : si un verrou n'arrive pas en 5 s, la migration échoue sans rien appliquer ; la relancer.
-- Les règles (confirmation, sécurité, quotas, fenêtres) vivent dans `packages/domain/src/plans`, jamais en SQL :
-- `plan_seat_take` ne garantit que la capacité et l'unicité d'une place.

set local lock_timeout = '5s';

-- ── Lieux de la liste ─────────────────────────────────────────────────────────
-- Amorcés par un import OpenStreetMap (`draft`), validés à la main dans l'administration : seul un lieu `listed` est
-- proposé. Jamais d'adresse numérotée : la voie seule.
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  zone_id text not null check (zone_id ~ '^([a-z]+(-[0-9]{1,2})?|cp-[0-9]{5})$'),
  city text not null check (city in ('paris', 'lyon', 'marseille', 'bordeaux', 'lille')),
  name text not null check (char_length(name) between 1 and 120),
  kind text not null check (kind in ('bar', 'bistrot', 'cafe', 'restaurant', 'cafe_jeux', 'cinema', 'musee', 'marche', 'parc', 'place', 'balade')),
  street text check (street is null or char_length(street) between 1 and 160),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  -- Cellule de l'index géographique (`cellOf`, ~0,1°).
  cell text not null,
  timezone text not null default 'Europe/Paris',
  source text not null check (source in ('osm', 'team', 'ambassador', 'suggestion')),
  -- Identifiant chez la source (OpenStreetMap : `node/123`) : un import rejoué ne crée pas de doublon.
  source_ref text,
  status text not null default 'draft' check (status in ('draft', 'listed', 'retired')),
  reviewed_at timestamptz,
  -- E-mail de la personne de l'équipe qui a relu (comme `admin_audit_log.admin_email`).
  reviewed_by text,
  created_at timestamptz not null default now()
);
create unique index if not exists places_source_ref_uniq on public.places (source, source_ref) where source_ref is not null;
create index if not exists places_zone_status_idx on public.places (zone_id, status);
create index if not exists places_cell_listed_idx on public.places (cell) where status = 'listed';

-- ── Plans ─────────────────────────────────────────────────────────────────────
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  -- Qui pose ; null si son compte est supprimé (le plan est alors annulé par le minuteur).
  host_id uuid references public.profiles (id) on delete set null,
  place_id uuid not null references public.places (id),
  zone_id text not null,
  cell text not null,
  title text not null check (char_length(title) between 3 and 60),
  starts_at timestamptz not null,
  -- Jour du plan, heure du lieu.
  local_day date not null,
  timezone text not null default 'Europe/Paris',
  capacity smallint not null check (capacity between 2 and 6),
  women_only boolean not null default false,
  -- 2 ou 3, figé à la création (`minTable` : lieu fermé et fréquenté avant 22 h, sinon 3).
  min_table smallint not null check (min_table in (2, 3)),
  status text not null default 'open' check (status in ('open', 'confirmed', 'ended', 'expired', 'cancelled', 'removed')),
  end_reason text check (end_reason is null or end_reason in ('not_enough', 'host_cancelled', 'host_gone', 'table_dropped', 'moderation', 'over')),
  -- Monte à chaque changement de la tablée : l'API écrit les confirmations par comparaison (nouvel essai si elle a bougé).
  seats_version integer not null default 0 check (seats_version >= 0),
  -- Relecture du titre après coup (filtre synchrone passé, publication immédiate).
  title_review text not null default 'pending' check (title_review in ('pending', 'ok', 'removed')),
  title_risk smallint not null default 0 check (title_risk between 0 and 100),
  title_reviewed_at timestamptz,
  title_reviewed_by text,
  -- Code de la page web du plan partagé (lot 2) ; null tant que personne ne l'a demandé.
  share_code text unique check (share_code is null or share_code ~ '^[A-Za-z0-9]{6,16}$'),
  confirmed_at timestamptz,
  ended_at timestamptz,
  after_notified_at timestamptz,
  chat_erased_at timestamptz,
  -- Fait mesuré le lendemain midi : au moins 2 personnes ont répondu autre chose que « Je n’ai pas pu venir ».
  took_place boolean,
  -- Plans d'exemple du compte de revue d'Apple (jamais vus d'un vrai compte) ; null pour un vrai plan.
  review_world uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint plans_capacity_min_table check (capacity >= min_table)
);
create index if not exists plans_zone_day_idx on public.plans (zone_id, local_day, status);
create index if not exists plans_cell_live_idx on public.plans (cell, local_day) where status in ('open', 'confirmed');
create index if not exists plans_host_idx on public.plans (host_id, created_at desc);
create index if not exists plans_status_start_idx on public.plans (status, starts_at);
create index if not exists plans_title_pending_idx on public.plans (created_at) where title_review = 'pending';
create index if not exists plans_place_idx on public.plans (place_id);
create index if not exists plans_review_world_idx on public.plans (review_world) where review_world is not null;

-- ── Places à la tablée ────────────────────────────────────────────────────────
-- La tablée = les places `pending` et `confirmed`, dans l'ordre d'arrivée. `confirmed_at` ne s'efface jamais.
-- Clé primaire `id` opaque, pas (plan_id, user_id) : la table est diffusée en temps réel, et un DELETE y est diffusé
-- avec sa clé primaire SANS passer par la RLS ; une clé (plan_id, user_id) dirait à n'importe quel abonné qui était
-- assis à quel plan. L'unicité d'une place reste garantie par `plan_seats_plan_user_key`.
create table if not exists public.plan_seats (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('host', 'guest')),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'left', 'removed')),
  joined_at timestamptz not null default now(),
  confirmed_at timestamptz,
  left_at timestamptz,
  -- « C’était comment ? »
  feeling text check (feeling is null or feeling in ('super', 'sympa', 'bof', 'absent')),
  feeling_at timestamptz,
  last_read_at timestamptz,
  constraint plan_seats_plan_user_key unique (plan_id, user_id),
  constraint plan_seats_confirmed_at check (status <> 'confirmed' or confirmed_at is not null)
);
create index if not exists plan_seats_user_idx on public.plan_seats (user_id, status);
create unique index if not exists plan_seats_one_host on public.plan_seats (plan_id) where role = 'host';

-- ── Chat du plan (calqué sur `group_messages`) ────────────────────────────────
-- Supprimé (lignes effacées) le lendemain du plan à 12 h, heure du lieu ; un message signalé garde son extrait dans
-- le signalement.
create table if not exists public.plan_messages (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  author_kind text not null check (author_kind in ('user', 'pet', 'system')),
  author_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('text', 'event')),
  body text check (body is null or char_length(body) <= 2000),
  -- Événement (arrivée, départ, confirmation, brise-glace, jour J) : écrit dans la langue de celui qui lit.
  event text,
  event_vars jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint plan_messages_body check ((kind = 'text') = (body is not null)),
  constraint plan_messages_event check ((kind = 'event') = (event is not null))
);
create index if not exists plan_messages_plan_idx on public.plan_messages (plan_id, created_at desc);
-- Suppression d'un compte (`on delete set null`) : sans cet index, chaque suppression parcourt la table.
create index if not exists plan_messages_author_idx on public.plan_messages (author_id) where author_id is not null;

-- ── Bonjours du lendemain ─────────────────────────────────────────────────────
-- Deux bonjours mutuels font un lien. Jamais lu par l'autre : sans réponse, personne ne le saura.
create table if not exists public.plan_hellos (
  plan_id uuid not null references public.plans (id) on delete cascade,
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (plan_id, from_user, to_user),
  constraint plan_hellos_not_self check (from_user <> to_user)
);
create index if not exists plan_hellos_to_idx on public.plan_hellos (to_user, from_user);
-- Suppression d'un compte (cascade sur `from_user`) : la clé primaire commence par `plan_id`, elle ne sert pas.
create index if not exists plan_hellos_from_idx on public.plan_hellos (from_user);

-- ── Tournée : à qui le plan a été montré (nombres réels), purgée à 30 jours ────
create table if not exists public.plan_showings (
  plan_id uuid not null references public.plans (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  featured boolean not null default false,
  shown_at timestamptz not null default now(),
  pushed_at timestamptz,
  primary key (plan_id, user_id)
);
create index if not exists plan_showings_user_idx on public.plan_showings (user_id, shown_at);
create index if not exists plan_showings_shown_idx on public.plan_showings (shown_at);

-- ── Les cinq questions et la question du jour ─────────────────────────────────
create table if not exists public.taste_answers (
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id text not null check (question_id ~ '^[a-z0-9_]{1,40}$'),
  choice text not null check (choice ~ '^[a-z0-9_]{1,40}$'),
  source text not null check (source in ('onboarding', 'daily')),
  answered_on date not null,
  primary key (user_id, question_id)
);

-- ── Colonnes ajoutées (nulles, sans réécriture) ───────────────────────────────
alter table public.profiles add column if not exists selfie_verified_at timestamptz;
comment on column public.profiles.selfie_verified_at is
  'Photo prise sur le moment et contrôlée (verdict ok de PhotoCheck). Aucune comparaison de visages (ADR 0001 §9).';
alter table public.profiles add column if not exists gender_set_at timestamptz;
comment on column public.profiles.gender_set_at is
  '« Tu es » répondu ou changé (une fois tous les 90 jours, jamais avec une place en cours).';

alter table public.links add column if not exists origin_plan_id uuid;
alter table public.links drop constraint if exists links_origin_plan_id_fkey;
alter table public.links
  add constraint links_origin_plan_id_fkey foreign key (origin_plan_id) references public.plans (id) on delete set null not valid;

alter table public.reports add column if not exists plan_id uuid;
alter table public.reports add column if not exists plan_message_id uuid;
alter table public.reports drop constraint if exists reports_plan_id_fkey;
alter table public.reports
  add constraint reports_plan_id_fkey foreign key (plan_id) references public.plans (id) on delete set null not valid;
alter table public.reports drop constraint if exists reports_plan_message_id_fkey;
alter table public.reports
  add constraint reports_plan_message_id_fkey foreign key (plan_message_id) references public.plan_messages (id) on delete set null not valid;

-- ── Prendre une place : capacité et unicité seulement ─────────────────────────
-- Verrou de la ligne du plan ; rend `taken` (place prise ou reprise), `already` (déjà assis), `full`, `closed` (plan
-- terminé, ou place retirée par la modération ou un blocage), `missing`. L'API relit ensuite la tablée, applique
-- `confirmedSeats` (domaine) et écrit les confirmations par comparaison de `seats_version`.
-- La place `host` est réservée à qui pose (`plans.host_id`) : toute autre demande lève une erreur (bogue de l'appelant).
create or replace function public.plan_seat_take(p_plan uuid, p_user uuid, p_role text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_plan public.plans%rowtype;
  v_seat public.plan_seats%rowtype;
  v_has_seat boolean;
  v_taken integer;
begin
  select * into v_plan from public.plans where id = p_plan for update;
  if not found then
    return 'missing';
  end if;
  if p_role not in ('host', 'guest') or (p_role = 'host' and p_user is distinct from v_plan.host_id) then
    raise exception 'plan_seat_take : la place host est réservée à qui pose le plan' using errcode = 'check_violation';
  end if;
  if v_plan.status not in ('open', 'confirmed') then
    return 'closed';
  end if;
  select * into v_seat from public.plan_seats where plan_id = p_plan and user_id = p_user;
  v_has_seat := found;
  if v_has_seat and v_seat.status in ('pending', 'confirmed') then
    return 'already';
  end if;
  if v_has_seat and v_seat.status = 'removed' then
    return 'closed';
  end if;
  select count(*) into v_taken from public.plan_seats where plan_id = p_plan and status in ('pending', 'confirmed');
  if v_taken >= v_plan.capacity then
    return 'full';
  end if;
  if v_has_seat then
    update public.plan_seats set status = 'pending', joined_at = now(), left_at = null where plan_id = p_plan and user_id = p_user;
  else
    insert into public.plan_seats (plan_id, user_id, role, status) values (p_plan, p_user, p_role, 'pending');
  end if;
  update public.plans set seats_version = seats_version + 1 where id = p_plan;
  return 'taken';
end;
$$;
revoke all on function public.plan_seat_take(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.plan_seat_take(uuid, uuid, text) to service_role;

-- ── RLS : l'API seule écrit ; l'app lit en temps réel ses places et les messages de ses tablées confirmées ──
alter table public.places enable row level security;
alter table public.plans enable row level security;
alter table public.plan_seats enable row level security;
alter table public.plan_messages enable row level security;
alter table public.plan_hellos enable row level security;
alter table public.plan_showings enable row level security;
alter table public.taste_answers enable row level security;

drop policy if exists "soi : lire ses places" on public.plan_seats;
create policy "soi : lire ses places" on public.plan_seats
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "places confirmées : lire les messages du plan" on public.plan_messages;
create policy "places confirmées : lire les messages du plan" on public.plan_messages
  for select to authenticated
  using (exists (
    select 1 from public.plan_seats s
    where s.plan_id = plan_messages.plan_id and s.user_id = (select auth.uid()) and s.status = 'confirmed'
  ));

-- Temps réel : l'app s'abonne aux messages du plan et à ses propres places (pour rafraîchir ; tout s'affiche depuis l'API).
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'plan_messages') then
    alter publication supabase_realtime add table public.plan_messages;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'plan_seats') then
    alter publication supabase_realtime add table public.plan_seats;
  end if;
end $$;
