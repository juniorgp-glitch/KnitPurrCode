-- Achievements (many more than the two recognitions), paw-print coins and the cosmetics shop.
-- Coins are never stored: balance = rewards of unlocked achievements - prices of purchases,
-- always computed on the server.
alter table public.achievements drop constraint if exists achievements_key_check;
alter table public.achievements add constraint achievements_key_check check (key ~ '^[a-z0-9_]{2,40}$');

create table if not exists public.purchases (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  item        text not null check (item ~ '^[a-z0-9_-]{2,40}$'),
  price       integer not null check (price >= 0),
  created_at  timestamptz not null default now(),
  primary key (user_id, item)
);
alter table public.purchases enable row level security;
drop policy if exists "purchases: read own" on public.purchases;
create policy "purchases: read own" on public.purchases for select using (auth.uid() = user_id);

-- Equipped cosmetics: {"name": "name-gold", "title": "title-gato", "frame": "frame-paw"}
alter table public.profiles add column if not exists cosmetics jsonb not null default '{}'::jsonb;
