-- Every practice (classroom) has at least one teacher and then its students.
-- classrooms.teacher_id stays as the class's main teacher; classroom_teachers assigns every
-- teacher of the same school to every class of that school, so whatever exercise a student is
-- doing, the teachers of their school can always watch it live (live view, history, results).

create table if not exists public.classroom_teachers (
  classroom_id uuid not null references public.classrooms (id) on delete cascade,
  teacher_id   uuid not null references public.profiles (id) on delete cascade,
  added_at     timestamptz not null default now(),
  primary key (classroom_id, teacher_id)
);
create index if not exists classroom_teachers_teacher_idx on public.classroom_teachers (teacher_id);
comment on table public.classroom_teachers is
  'Teachers assigned to a classroom: its main teacher plus every teacher of the same school.';

alter table public.classroom_teachers enable row level security;

drop policy if exists "Teachers read their assignments" on public.classroom_teachers;
create policy "Teachers read their assignments" on public.classroom_teachers
  for select to authenticated
  using (teacher_id = (select auth.uid()) or (select public.is_admin()));

-- ── Keep the assignment complete, whatever order classes and teachers are created in ──
-- A class gets its main teacher and every teacher of its school.
create or replace function public.assign_classroom_teachers()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.classroom_teachers (classroom_id, teacher_id)
  select new.id, new.teacher_id
  union
  select new.id, p.id
  from public.profiles p
  where p.role = 'teacher' and new.organization_id is not null and p.organization_id = new.organization_id
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists classrooms_assign_teachers on public.classrooms;
create trigger classrooms_assign_teachers
  after insert or update of teacher_id, organization_id on public.classrooms
  for each row execute function public.assign_classroom_teachers();

-- A teacher (new, or moved to another school) gets every class of their school.
create or replace function public.assign_teacher_classrooms()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.role = 'teacher' and new.organization_id is not null then
    insert into public.classroom_teachers (classroom_id, teacher_id)
    select c.id, new.id from public.classrooms c where c.organization_id = new.organization_id
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_assign_classrooms on public.profiles;
create trigger profiles_assign_classrooms
  after insert or update of role, organization_id on public.profiles
  for each row execute function public.assign_teacher_classrooms();

-- Backfill: every existing class, its main teacher and the teachers of its school
insert into public.classroom_teachers (classroom_id, teacher_id)
select c.id, c.teacher_id from public.classrooms c
union
select c.id, p.id
from public.classrooms c
join public.profiles p on p.organization_id = c.organization_id and p.role = 'teacher'
on conflict do nothing;

-- ── RLS helpers: "teacher of the class" now means any assigned teacher ──
create or replace function public.is_classroom_teacher(target_classroom uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.classrooms
    where id = target_classroom and teacher_id = auth.uid()
  ) or exists (
    select 1 from public.classroom_teachers
    where classroom_id = target_classroom and teacher_id = auth.uid()
  )
$$;

create or replace function public.teaches_student(target_student uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.classroom_members m
    where m.student_id = target_student and public.is_classroom_teacher(m.classroom_id)
  )
$$;

create or replace function public.can_view_session(target_session uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.live_sessions s
    where s.id = target_session
      and (s.student_id = auth.uid() or public.is_classroom_teacher(s.classroom_id))
  )
$$;

create or replace function public.can_view_attempt(target_attempt uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.attempts at
    join public.assignments a on a.id = at.assignment_id
    where at.id = target_attempt
      and (at.student_id = auth.uid() or public.is_classroom_teacher(a.classroom_id))
  )
$$;

-- Assigned teachers also read the class itself (the main teacher keeps edit/delete rights)
drop policy if exists "Teacher or members read classroom" on public.classrooms;
create policy "Teacher or members read classroom" on public.classrooms
  for select to authenticated
  using (public.is_classroom_teacher(id) or public.is_classroom_member(id));
