-- Série sobre et signaux de soin (docs/adr/0001-plans.md, C1 bis et C3 ; C5 : tables de la séance commune).
--
-- `seance_streaks` : la série de chaque personne (jours de séance faite), écrite par `AnswerDailySeance`.
-- `care_days` : un compte par personne et par jour des gestes de soin (geste, tranche horaire, « devance »), écrit par
-- le cas d'usage du soin ; effacé après 35 jours. Aucune heure exacte n'est gardée, aucune durée d'écran.
--
-- Sûre sur une base peuplée, à appliquer avant le nouveau code : deux tables neuves (vides), une fonction neuve ;
-- RLS activée sans politique (seule l'API, clé de service, les lit et les écrit).

set local lock_timeout = '5s';

create table if not exists public.seance_streaks (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  current integer not null default 0 check (current >= 0),
  last_day date,
  updated_at timestamptz not null default now()
);

create table if not exists public.care_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  feed smallint not null default 0,
  play smallint not null default 0,
  nap smallint not null default 0,
  cuddle smallint not null default 0,
  morning smallint not null default 0,
  daytime smallint not null default 0,
  evening smallint not null default 0,
  ahead smallint not null default 0,
  primary key (user_id, day)
);
create index if not exists care_days_day_idx on public.care_days (day);

alter table public.seance_streaks enable row level security;
alter table public.care_days enable row level security;

-- Ajoute un geste au compte du jour, sans course entre deux soins simultanés.
create or replace function public.care_day_add(
  p_user uuid, p_day date, p_feed smallint, p_play smallint, p_nap smallint, p_cuddle smallint,
  p_morning smallint, p_daytime smallint, p_evening smallint, p_ahead smallint
)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.care_days as c (user_id, day, feed, play, nap, cuddle, morning, daytime, evening, ahead)
  values (p_user, p_day, p_feed, p_play, p_nap, p_cuddle, p_morning, p_daytime, p_evening, p_ahead)
  on conflict (user_id, day) do update set
    feed = least(c.feed + excluded.feed, 32767),
    play = least(c.play + excluded.play, 32767),
    nap = least(c.nap + excluded.nap, 32767),
    cuddle = least(c.cuddle + excluded.cuddle, 32767),
    morning = least(c.morning + excluded.morning, 32767),
    daytime = least(c.daytime + excluded.daytime, 32767),
    evening = least(c.evening + excluded.evening, 32767),
    ahead = least(c.ahead + excluded.ahead, 32767);
$$;
revoke all on function public.care_day_add(uuid, date, smallint, smallint, smallint, smallint, smallint, smallint, smallint, smallint) from public, anon, authenticated;
grant execute on function public.care_day_add(uuid, date, smallint, smallint, smallint, smallint, smallint, smallint, smallint, smallint) to service_role;
