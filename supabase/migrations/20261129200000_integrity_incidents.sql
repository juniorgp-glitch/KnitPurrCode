-- MichiCode files an automatic incident when a student asks it to solve the exercise for them.
alter table public.incidents drop constraint if exists incidents_category_check;
alter table public.incidents
  add constraint incidents_category_check
  check (category in ('bug', 'content', 'account', 'classroom', 'abuse', 'other', 'integrity'));

alter table public.incidents add column if not exists source text not null default 'user'
  check (source in ('user', 'michicode'));
comment on column public.incidents.source is 'user = reported by a person; michicode = filed automatically by the tutor.';
