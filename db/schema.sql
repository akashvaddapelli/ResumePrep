-- Run once in the Neon Console SQL Editor, after turning on Auth and the Data API.

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.user_id()) unique,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.user_id()),
  resume_text text,
  job_description_raw text,
  job_description_interpreted text,
  experience_level text,
  interview_type text[],
  company_name text,
  ats_score integer,
  ats_feedback jsonb,
  created_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id text not null default (auth.user_id()),
  category text not null,
  question_text text not null,
  difficulty text not null default 'Medium',
  is_practiced boolean not null default false,
  question_type text not null default 'open_ended',
  options jsonb,
  correct_answer text,
  explanation text,
  created_at timestamptz not null default now()
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id text not null default (auth.user_id()),
  answer_text text not null,
  confidence_score integer,
  feedback_text text,
  sample_answer text,
  weak_areas text[],
  audio_data text,
  created_at timestamptz not null default now()
);

create table public.streaks (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.user_id()) unique,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_active_date date,
  updated_at timestamptz not null default now()
);

create table public.mcq_results (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default (auth.user_id()),
  session_id uuid not null references public.sessions(id) on delete cascade,
  total_questions integer not null default 0,
  correct_answers integer not null default 0,
  score_percentage numeric not null default 0,
  weakest_topic text,
  created_at timestamptz not null default now()
);

-- Each signed-in user can reach only their own rows.

alter table public.profiles enable row level security;
grant select, insert, update, delete on public.profiles to authenticated;
create policy "own rows" on public.profiles for all to authenticated
  using ((select auth.user_id()) = user_id) with check ((select auth.user_id()) = user_id);

alter table public.sessions enable row level security;
grant select, insert, update, delete on public.sessions to authenticated;
create policy "own rows" on public.sessions for all to authenticated
  using ((select auth.user_id()) = user_id) with check ((select auth.user_id()) = user_id);

alter table public.questions enable row level security;
grant select, insert, update, delete on public.questions to authenticated;
create policy "own rows" on public.questions for all to authenticated
  using ((select auth.user_id()) = user_id) with check ((select auth.user_id()) = user_id);

alter table public.answers enable row level security;
grant select, insert, update, delete on public.answers to authenticated;
create policy "own rows" on public.answers for all to authenticated
  using ((select auth.user_id()) = user_id) with check ((select auth.user_id()) = user_id);

alter table public.streaks enable row level security;
grant select, insert, update, delete on public.streaks to authenticated;
create policy "own rows" on public.streaks for all to authenticated
  using ((select auth.user_id()) = user_id) with check ((select auth.user_id()) = user_id);

alter table public.mcq_results enable row level security;
grant select, insert, update, delete on public.mcq_results to authenticated;
create policy "own rows" on public.mcq_results for all to authenticated
  using ((select auth.user_id()) = user_id) with check ((select auth.user_id()) = user_id);
