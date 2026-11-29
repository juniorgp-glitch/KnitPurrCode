-- What the student's editor screen looks like right now (view mode, tab, keyboard input,
-- panels, loose blocks...), so the teacher's live view can mirror the student's screen.
alter table public.live_sessions add column if not exists screen jsonb not null default '{}'::jsonb;
comment on column public.live_sessions.screen is 'Mirror of the student''s editor screen: {view, tab, stdin, brief, tutor, loose, editing}.';
