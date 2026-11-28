-- =============================================================================
-- KnitPurrCode: initial schema
--
--   organizations (schools & academies)
--     └── profiles (students, teachers, admins: 1:1 with auth.users)
--     └── classrooms (owned by a teacher, students join with a code)
--           └── classroom_members (students in a classroom)
--           └── assignments (exercises given to a classroom)
--                 └── attempts (a student's live block workspace for an assignment)
--                       └── attempt_events (runs, errors, hints: raw data for class insights)
--   exercises (shared library when organization_id is null, or private to an organization)
--     └── exercise_solutions (teachers only: students can never read them)
-- =============================================================================

-- ── Types ────────────────────────────────────────────────────────────────────
create type public.organization_type as enum ('school', 'academy');
create type public.user_role as enum ('student', 'teacher', 'admin');
create type public.attempt_status as enum ('in_progress', 'stuck', 'completed');
create type public.attempt_event_type as enum ('run', 'error', 'hint_requested', 'hint_given', 'completed');

-- ── Tables ───────────────────────────────────────────────────────────────────
create table public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  type        public.organization_type not null,
  city        text,
  created_at  timestamptz not null default now()
);
comment on table public.organizations is 'Schools and academies. Top-level tenant.';

create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  organization_id  uuid references public.organizations (id) on delete set null,
  full_name        text not null default '',
  role             public.user_role not null default 'student',
  created_at       timestamptz not null default now()
);
comment on table public.profiles is 'App user data, 1:1 with auth.users. Role and organization are set by the backend, never by the user.';

create table public.classrooms (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations (id) on delete cascade,
  teacher_id       uuid not null references public.profiles (id) on delete cascade,
  name             text not null,
  join_code        text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at       timestamptz not null default now()
);
comment on column public.classrooms.join_code is 'Short code students type to join the classroom.';

create table public.classroom_members (
  classroom_id  uuid not null references public.classrooms (id) on delete cascade,
  student_id    uuid not null references public.profiles (id) on delete cascade,
  joined_at     timestamptz not null default now(),
  primary key (classroom_id, student_id)
);

create table public.exercises (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid references public.organizations (id) on delete cascade,
  created_by       uuid references public.profiles (id) on delete set null,
  title            text not null,
  concept          text not null,
  description      text not null default '',
  difficulty       smallint not null default 1 check (difficulty between 1 and 3),
  starter_blocks   jsonb not null default '[]'::jsonb,
  created_at       timestamptz not null default now()
);
comment on column public.exercises.organization_id is 'NULL = shared library visible to every organization.';
comment on column public.exercises.starter_blocks is 'Initial (often buggy) block program the student reads or fixes.';

create table public.exercise_solutions (
  exercise_id      uuid primary key references public.exercises (id) on delete cascade,
  solution_blocks  jsonb not null,
  created_at       timestamptz not null default now()
);
comment on table public.exercise_solutions is 'Kept apart from exercises so RLS can hide them from students.';

create table public.assignments (
  id            uuid primary key default gen_random_uuid(),
  classroom_id  uuid not null references public.classrooms (id) on delete cascade,
  exercise_id   uuid not null references public.exercises (id) on delete cascade,
  due_at        timestamptz,
  created_at    timestamptz not null default now(),
  unique (classroom_id, exercise_id)
);

create table public.attempts (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  blocks         jsonb not null default '[]'::jsonb,
  status         public.attempt_status not null default 'in_progress',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (assignment_id, student_id)
);
comment on table public.attempts is 'Live state of a student''s workspace. Streamed to the teacher via Realtime.';

create table public.attempt_events (
  id          bigint generated always as identity primary key,
  attempt_id  uuid not null references public.attempts (id) on delete cascade,
  type        public.attempt_event_type not null,
  payload     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
comment on table public.attempt_events is 'Append-only log used to diagnose students and detect class-wide error patterns.';

-- ── Indexes (foreign keys and common lookups) ───────────────────────────────
create index on public.profiles (organization_id);
create index on public.classrooms (organization_id);
create index on public.classrooms (teacher_id);
create index on public.classroom_members (student_id);
create index on public.exercises (organization_id);
create index on public.assignments (exercise_id);
create index on public.attempts (student_id);
create index on public.attempt_events (attempt_id, created_at);

-- ── Triggers ─────────────────────────────────────────────────────────────────
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger attempts_set_updated_at
  before update on public.attempts
  for each row execute function public.set_updated_at();

-- Every new auth user gets a profile. Role always starts as 'student'.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── RLS helper functions ─────────────────────────────────────────────────────
-- SECURITY DEFINER so policies can use them without recursive RLS checks.
create function public.current_org_id()
returns uuid
language sql stable security definer set search_path = ''
as $$ select organization_id from public.profiles where id = auth.uid() $$;

create function public.current_user_role()
returns public.user_role
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

create function public.is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(public.current_user_role() in ('teacher', 'admin'), false) $$;

create function public.is_classroom_teacher(target_classroom uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.classrooms
    where id = target_classroom and teacher_id = auth.uid()
  )
$$;

create function public.is_classroom_member(target_classroom uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.classroom_members
    where classroom_id = target_classroom and student_id = auth.uid()
  )
$$;

create function public.assignment_classroom(target_assignment uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$ select classroom_id from public.assignments where id = target_assignment $$;

create function public.can_view_attempt(target_attempt uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.attempts at
    join public.assignments a on a.id = at.assignment_id
    join public.classrooms c on c.id = a.classroom_id
    where at.id = target_attempt
      and (at.student_id = auth.uid() or c.teacher_id = auth.uid())
  )
$$;

create function public.owns_attempt(target_attempt uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.attempts
    where id = target_attempt and student_id = auth.uid()
  )
$$;

-- ── Row Level Security ───────────────────────────────────────────────────────
alter table public.organizations      enable row level security;
alter table public.profiles           enable row level security;
alter table public.classrooms         enable row level security;
alter table public.classroom_members  enable row level security;
alter table public.exercises          enable row level security;
alter table public.exercise_solutions enable row level security;
alter table public.assignments        enable row level security;
alter table public.attempts           enable row level security;
alter table public.attempt_events     enable row level security;

-- organizations: you only see your own organization
create policy "Members read their organization" on public.organizations
  for select to authenticated
  using (id = (select public.current_org_id()));

-- profiles: you see yourself; staff see people in their organization
create policy "Read own profile or org profiles as staff" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (organization_id = (select public.current_org_id()) and (select public.is_staff()))
  );

create policy "Update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Users may only change their name: role and organization are column-protected.
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;

-- classrooms
create policy "Teacher or members read classroom" on public.classrooms
  for select to authenticated
  using (teacher_id = (select auth.uid()) or public.is_classroom_member(id));

create policy "Staff create classrooms in their organization" on public.classrooms
  for insert to authenticated
  with check (
    teacher_id = (select auth.uid())
    and organization_id = (select public.current_org_id())
    and (select public.is_staff())
  );

create policy "Teacher updates own classroom" on public.classrooms
  for update to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

create policy "Teacher deletes own classroom" on public.classrooms
  for delete to authenticated
  using (teacher_id = (select auth.uid()));

-- classroom_members (students join through the join_classroom() function)
create policy "Student or teacher read membership" on public.classroom_members
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_classroom_teacher(classroom_id));

create policy "Teacher adds members" on public.classroom_members
  for insert to authenticated
  with check (public.is_classroom_teacher(classroom_id));

create policy "Teacher removes members or student leaves" on public.classroom_members
  for delete to authenticated
  using (student_id = (select auth.uid()) or public.is_classroom_teacher(classroom_id));

-- exercises: shared library + your organization's exercises
create policy "Read shared or own organization exercises" on public.exercises
  for select to authenticated
  using (organization_id is null or organization_id = (select public.current_org_id()));

create policy "Staff create organization exercises" on public.exercises
  for insert to authenticated
  with check ((select public.is_staff()) and organization_id = (select public.current_org_id()));

create policy "Staff update organization exercises" on public.exercises
  for update to authenticated
  using ((select public.is_staff()) and organization_id = (select public.current_org_id()))
  with check ((select public.is_staff()) and organization_id = (select public.current_org_id()));

create policy "Staff delete organization exercises" on public.exercises
  for delete to authenticated
  using ((select public.is_staff()) and organization_id = (select public.current_org_id()));

-- exercise_solutions: staff only, never students
create policy "Staff read solutions" on public.exercise_solutions
  for select to authenticated
  using (
    (select public.is_staff())
    and exists (
      select 1 from public.exercises e
      where e.id = exercise_id
        and (e.organization_id is null or e.organization_id = (select public.current_org_id()))
    )
  );

create policy "Staff manage organization solutions" on public.exercise_solutions
  for all to authenticated
  using (
    (select public.is_staff())
    and exists (
      select 1 from public.exercises e
      where e.id = exercise_id and e.organization_id = (select public.current_org_id())
    )
  )
  with check (
    (select public.is_staff())
    and exists (
      select 1 from public.exercises e
      where e.id = exercise_id and e.organization_id = (select public.current_org_id())
    )
  );

-- assignments
create policy "Teacher or members read assignments" on public.assignments
  for select to authenticated
  using (public.is_classroom_teacher(classroom_id) or public.is_classroom_member(classroom_id));

create policy "Teacher manages assignments" on public.assignments
  for all to authenticated
  using (public.is_classroom_teacher(classroom_id))
  with check (public.is_classroom_teacher(classroom_id));

-- attempts: the student owns it, the classroom teacher watches it
create policy "Student or teacher read attempts" on public.attempts
  for select to authenticated
  using (
    student_id = (select auth.uid())
    or public.is_classroom_teacher(public.assignment_classroom(assignment_id))
  );

create policy "Student starts own attempt" on public.attempts
  for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and public.is_classroom_member(public.assignment_classroom(assignment_id))
  );

create policy "Student updates own attempt" on public.attempts
  for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));

-- attempt_events: append-only for the student, readable by the teacher
create policy "Student or teacher read events" on public.attempt_events
  for select to authenticated
  using (public.can_view_attempt(attempt_id));

create policy "Student logs own events" on public.attempt_events
  for insert to authenticated
  with check (public.owns_attempt(attempt_id));

-- ── Functions callable from the app ──────────────────────────────────────────
-- Student joins a classroom with its code. Also links them to the organization.
create function public.join_classroom(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.classrooms%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into target from public.classrooms where join_code = upper(trim(code));
  if not found then
    raise exception 'Invalid classroom code';
  end if;

  insert into public.classroom_members (classroom_id, student_id)
  values (target.id, auth.uid())
  on conflict do nothing;

  update public.profiles
  set organization_id = target.organization_id
  where id = auth.uid() and organization_id is null;

  return target.id;
end;
$$;

revoke execute on function public.join_classroom(text) from public, anon;
grant execute on function public.join_classroom(text) to authenticated;

-- ── Realtime: teacher dashboard subscribes to these (RLS still applies) ─────
alter publication supabase_realtime add table public.attempts, public.attempt_events;
