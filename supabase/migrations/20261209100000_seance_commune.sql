-- Séance du jour commune (docs/adr/0001-plans.md, Correction C2) : la séance gelée de chaque jour, et les réponses
-- des builds « Plans » (les anciennes builds gardent `chemin_sessions`, `chemin_answers`).
--
-- Sûre sur une base peuplée, à appliquer AVANT le nouveau code (l'API d'avant ignore tout ceci) :
-- - deux tables neuves (vides) : contraintes et index libres ;
-- - RLS activée sans politique : seule l'API (clé de service) les lit et les écrit.
-- `care_days` (signaux de soin, C3) arrive avec la composition des tablées (lot 2).

set local lock_timeout = '5s';

-- La séance d'un jour, écrite la veille par le minuteur (ou à la première lecture), puis jamais changée.
create table if not exists public.daily_seances (
  day date primary key,
  step_id text not null,
  question_ids text[] not null check (cardinality(question_ids) between 1 and 5),
  created_at timestamptz not null default now()
);

-- Réponses aux séances communes : un choix, une position de curseur, ou « je passe » (qui ne compte pour rien).
-- Effacées après 90 jours (le profil de vision ne garde que des moyennes par axe).
create table if not exists public.seance_answers (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  question_id text not null,
  option_id text,
  value smallint check (value is null or value between 0 and 100),
  skipped boolean not null default false,
  axis text,
  signal double precision,
  answered_at timestamptz not null default now(),
  primary key (user_id, day, question_id),
  check (skipped or option_id is not null or value is not null)
);
create index if not exists seance_answers_day_question_idx on public.seance_answers (day, question_id);

alter table public.daily_seances enable row level security;
alter table public.seance_answers enable row level security;
