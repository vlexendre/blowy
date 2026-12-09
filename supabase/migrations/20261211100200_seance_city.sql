-- Séance du jour commune (ADR 0001, C6, lot 2) : la ligne « Aujourd’hui à Paris » en fin de séance, part réelle d'une
-- réponse dans la ville, à partir de 50 réponses. La ville (l'une des cinq, ou null) est notée avec la réponse ; rien
-- de plus précis (ni zone, ni position). Lecture par `seance_answer_counts` : des comptes par option (`{ option: n }`),
-- jamais une personne.
--
-- Sûre sur une base peuplée : colonne nulle sans défaut (aucune réécriture) ; `seance_answers` est récente et petite
-- (90 jours au plus), l'index partiel ne porte que sur les lignes à ville.

set local lock_timeout = '5s';

alter table public.seance_answers add column if not exists city text;
comment on column public.seance_answers.city is
  'Ville du plan de la personne au moment de la réponse (paris, lyon, marseille, bordeaux, lille) ; null hors des cinq villes.';

create index if not exists seance_answers_city_idx on public.seance_answers (day, question_id, city) where city is not null and not skipped;

create or replace function public.seance_answer_counts(p_day date, p_question text, p_city text)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_object_agg(c.option_id, c.n), '{}'::jsonb)
  from (
    select a.option_id, count(*) as n
    from public.seance_answers a
    where a.day = p_day and a.question_id = p_question and a.city = p_city and not a.skipped and a.option_id is not null
    group by a.option_id
  ) c;
$$;
revoke all on function public.seance_answer_counts(date, text, text) from public, anon, authenticated;
grant execute on function public.seance_answer_counts(date, text, text) to service_role;
