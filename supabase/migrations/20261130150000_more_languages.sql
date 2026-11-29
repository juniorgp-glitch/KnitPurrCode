-- Python and JavaScript join C and C++ (same blocks, same editor, dynamic interpreter).
alter table public.classrooms drop constraint if exists classrooms_language_check;
alter table public.classrooms add constraint classrooms_language_check check (language in ('c', 'cpp', 'py', 'js'));
alter table public.submissions drop constraint if exists submissions_lang_check;
alter table public.submissions add constraint submissions_lang_check check (lang in ('c', 'cpp', 'py', 'js'));
alter table public.live_sessions drop constraint if exists live_sessions_lang_check;
alter table public.live_sessions add constraint live_sessions_lang_check check (lang in ('c', 'cpp', 'py', 'js'));
