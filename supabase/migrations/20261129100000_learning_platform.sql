-- =============================================================================
-- Learning platform: submissions (Git-style history), live sessions for real-time
-- supervision, MichiCode conversations, achievements, incidents, reviews, rate limits.
--
-- Writes go through the backend (secret key) after validation; the browser only reads
-- what RLS allows (and receives Realtime changes filtered by the same rules).
-- =============================================================================

-- ── Profiles and classrooms: public slugs used by the app catalogue ──────────
alter table public.profiles
  add column if not exists slug text unique,
  add column if not exists bio text not null default '',
  add column if not exists display_badge text not null default 'none'
    check (display_badge in ('none', 'hacker', 'flawless', 'alternate')),
  add column if not exists prefs jsonb not null default '{}'::jsonb;

comment on column public.profiles.slug is 'Stable public id used by the frontend catalogue (e.g. s-aina).';
comment on column public.profiles.display_badge is 'Which unlocked recognition colours the user name.';

alter table public.classrooms
  add column if not exists slug text unique,
  add column if not exists language text not null default 'c' check (language in ('c', 'cpp'));

-- ── Helpers ──────────────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(public.current_user_role() = 'admin', false) $$;

-- Teacher of any classroom the student belongs to
create or replace function public.teaches_student(target_student uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.classroom_members m
    join public.classrooms c on c.id = m.classroom_id
    where m.student_id = target_student and c.teacher_id = auth.uid()
  )
$$;

-- ── Exercise results (one row per student and exercise) ─────────────────────
create table public.exercise_results (
  student_id     uuid not null references public.profiles (id) on delete cascade,
  exercise_slug  text not null,
  course_slug    text not null,
  difficulty     smallint not null check (difficulty between 1 and 6),
  attempts       integer not null default 0,
  passed         boolean not null default false,
  first_try      boolean not null default false,
  best_score     smallint not null default 0 check (best_score between 0 and 100),
  passed_at      timestamptz,
  updated_at     timestamptz not null default now(),
  primary key (student_id, exercise_slug)
);
comment on column public.exercise_results.first_try is 'Passed on the very first submission.';

-- ── Submissions: every Submit is a saved version (no manual commits) ─────────
create table public.submissions (
  id             bigint generated always as identity primary key,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  classroom_id   uuid references public.classrooms (id) on delete set null,
  exercise_slug  text not null,
  version        integer not null,
  lang           text not null check (lang in ('c', 'cpp')),
  code           text not null check (char_length(code) <= 20000),
  compile_ok     boolean not null,
  diagnostics    jsonb not null default '[]'::jsonb,
  tests          jsonb not null default '[]'::jsonb,
  requirements   jsonb not null default '[]'::jsonb,
  score          smallint not null default 0,
  passed         boolean not null default false,
  created_at     timestamptz not null default now(),
  unique (student_id, exercise_slug, version)
);
create index on public.submissions (classroom_id, created_at desc);

-- ── Live sessions: what the student is editing right now ────────────────────
create table public.live_sessions (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.profiles (id) on delete cascade,
  classroom_id   uuid references public.classrooms (id) on delete cascade,
  exercise_slug  text not null,
  lang           text not null check (lang in ('c', 'cpp')),
  code           text not null default '' check (char_length(code) <= 20000),
  diagnostics    jsonb not null default '[]'::jsonb,
  selected       text not null default '',
  status         text not null default 'editing' check (status in ('editing', 'running', 'passed', 'failed', 'error')),
  last_output    text not null default '' check (char_length(last_output) <= 4000),
  updated_at     timestamptz not null default now(),
  unique (student_id, exercise_slug)
);
create index on public.live_sessions (classroom_id, updated_at desc);

create table public.tutor_messages (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references public.live_sessions (id) on delete cascade,
  role        text not null check (role in ('student', 'tutor')),
  mode        text not null default 'explain' check (mode in ('explain', 'hint', 'review', 'block', 'error')),
  text        text not null check (char_length(text) <= 4000),
  created_at  timestamptz not null default now()
);
create index on public.tutor_messages (session_id, created_at);

create or replace function public.can_view_session(target_session uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.live_sessions s
    left join public.classrooms c on c.id = s.classroom_id
    where s.id = target_session and (s.student_id = auth.uid() or c.teacher_id = auth.uid())
  )
$$;

-- ── Achievements ─────────────────────────────────────────────────────────────
create table public.achievements (
  student_id   uuid not null references public.profiles (id) on delete cascade,
  key          text not null check (key in ('hacker', 'flawless')),
  unlocked_at  timestamptz not null default now(),
  primary key (student_id, key)
);

-- ── Incidents reported by students and teachers ─────────────────────────────
create table public.incidents (
  id             bigint generated always as identity primary key,
  reporter_id    uuid references public.profiles (id) on delete set null,
  reporter_name  text not null,
  reporter_role  public.user_role not null,
  category       text not null check (category in ('bug', 'content', 'account', 'classroom', 'abuse', 'other')),
  description    text not null check (char_length(description) between 10 and 2000),
  page           text not null default '' check (char_length(page) <= 300),
  status         text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'dismissed')),
  admin_note     text not null default '' check (char_length(admin_note) <= 2000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index on public.incidents (status, created_at desc);

-- ── Reviews (five stars). Demo rows are flagged and labelled in the UI ──────
create table public.reviews (
  id           bigint generated always as identity primary key,
  author_id    uuid references public.profiles (id) on delete cascade,
  author_name  text not null check (char_length(author_name) between 1 and 80),
  author_role  text not null check (author_role in ('student', 'teacher', 'admin', 'demo')),
  rating       smallint not null check (rating between 1 and 5),
  text         text not null check (char_length(text) between 10 and 600),
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now()
);
create unique index reviews_one_per_user on public.reviews (author_id) where author_id is not null;

-- ── Rate limits (fixed windows, checked atomically by the backend) ──────────
create table public.usage_counters (
  user_id       uuid not null,
  bucket        text not null,
  window_start  timestamptz not null,
  count         integer not null default 0,
  primary key (user_id, bucket, window_start)
);

create or replace function public.bump_usage(p_user uuid, p_bucket text, p_window_seconds integer, p_limit integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  c integer;
begin
  insert into public.usage_counters (user_id, bucket, window_start, count)
  values (p_user, p_bucket, w, 1)
  on conflict (user_id, bucket, window_start) do update set count = public.usage_counters.count + 1
  returning count into c;
  delete from public.usage_counters where window_start < now() - interval '2 days';
  return c <= p_limit;
end;
$$;
revoke execute on function public.bump_usage(uuid, text, integer, integer) from public, anon, authenticated;

-- ── Row Level Security ───────────────────────────────────────────────────────
alter table public.exercise_results enable row level security;
alter table public.submissions      enable row level security;
alter table public.live_sessions    enable row level security;
alter table public.tutor_messages   enable row level security;
alter table public.achievements     enable row level security;
alter table public.incidents        enable row level security;
alter table public.reviews          enable row level security;
alter table public.usage_counters   enable row level security;

create policy "Own or taught results" on public.exercise_results
  for select to authenticated
  using (student_id = (select auth.uid()) or public.teaches_student(student_id));

create policy "Own or classroom submissions" on public.submissions
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_classroom_teacher(classroom_id));

create policy "Own or classroom live sessions" on public.live_sessions
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_classroom_teacher(classroom_id));

create policy "Visible session messages" on public.tutor_messages
  for select to authenticated
  using (public.can_view_session(session_id));

create policy "Own or taught achievements" on public.achievements
  for select to authenticated
  using (student_id = (select auth.uid()) or public.teaches_student(student_id));

create policy "Reporter or admin read incidents" on public.incidents
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));

create policy "Anyone reads reviews" on public.reviews
  for select to anon, authenticated
  using (true);

-- usage_counters: no policies (backend only)

-- ── Realtime: the teacher's live view subscribes to these (RLS applies) ─────
alter publication supabase_realtime add table public.live_sessions, public.tutor_messages;
