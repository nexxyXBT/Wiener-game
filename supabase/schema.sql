-- ============================================================================
-- $WIENER DOGE RUNNER (v3) — Supabase Schema & Leaderboard Functions
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Players table (one row per Telegram user)
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  telegram_id bigint unique not null,
  username text,
  first_name text not null default 'Runner',
  last_name text,
  photo_url text,
  best_score integer not null default 0 check (best_score >= 0),
  best_hotdogs integer not null default 0 check (best_hotdogs >= 0),
  total_hotdogs bigint not null default 0 check (total_hotdogs >= 0),
  total_runs integer not null default 0 check (total_runs >= 0),
  total_smashes integer not null default 0 check (total_smashes >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  last_played_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Runs history table (powers Weekly leaderboard + anti-cheat audit log)
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  telegram_id bigint not null,
  score integer not null check (score >= 0),
  hotdogs integer not null default 0 check (hotdogs >= 0),
  smashes integer not null default 0 check (smashes >= 0),
  duration_ms integer not null default 0 check (duration_ms >= 0),
  created_at timestamptz not null default now()
);

-- 3. Indexes for fast leaderboard queries
create index if not exists idx_players_best_score
  on public.players (best_score desc, updated_at asc);

create index if not exists idx_players_total_hotdogs
  on public.players (total_hotdogs desc, best_score desc);

create index if not exists idx_runs_created_score
  on public.runs (created_at desc, score desc);

create index if not exists idx_runs_telegram_created
  on public.runs (telegram_id, created_at desc);

-- 4. Enable Row Level Security (RLS)
-- All writes go through Vercel serverless functions using SUPABASE_SERVICE_ROLE_KEY,
-- which bypasses RLS after verifying Telegram initData signatures.
alter table public.players enable row level security;
alter table public.runs enable row level security;

-- Drop & recreate safe read-only policies if needed (optional; service role handles API reads too)
drop policy if exists "Deny direct anon writes on players" on public.players;
drop policy if exists "Deny direct anon writes on runs" on public.runs;

-- 5. RPC: Weekly Leaderboard (best single run in the last 7 days per player)
create or replace function public.get_weekly_leaderboard(p_limit integer default 50)
returns table (
  telegram_id bigint,
  username text,
  first_name text,
  photo_url text,
  score integer,
  hotdogs bigint,
  total_runs bigint
)
language sql
stable
security definer
as $$
  with weekly_stats as (
    select
      r.telegram_id,
      max(r.score)::integer as best_weekly_score,
      sum(r.hotdogs)::bigint as weekly_hotdogs,
      count(*)::bigint as weekly_runs,
      min(r.created_at) as first_run_at
    from public.runs r
    where r.created_at >= now() - interval '7 days'
    group by r.telegram_id
  )
  select
    p.telegram_id,
    p.username,
    p.first_name,
    p.photo_url,
    w.best_weekly_score as score,
    w.weekly_hotdogs as hotdogs,
    w.weekly_runs as total_runs
  from weekly_stats w
  join public.players p on p.telegram_id = w.telegram_id
  order by w.best_weekly_score desc, w.weekly_hotdogs desc, w.first_run_at asc
  limit greatest(1, least(p_limit, 100));
$$;

-- 6. RPC: Player Ranks (all-time score rank + total hotdogs rank)
create or replace function public.get_player_ranks(p_telegram_id bigint)
returns table (
  all_time_rank bigint,
  hotdogs_rank bigint,
  total_players bigint
)
language sql
stable
security definer
as $$
  with target as (
    select best_score, total_hotdogs, updated_at
    from public.players
    where telegram_id = p_telegram_id
  )
  select
    (
      select count(*) + 1
      from public.players p, target t
      where p.best_score > t.best_score
         or (p.best_score = t.best_score and p.updated_at < t.updated_at)
    )::bigint as all_time_rank,
    (
      select count(*) + 1
      from public.players p, target t
      where p.total_hotdogs > t.total_hotdogs
         or (p.total_hotdogs = t.total_hotdogs and p.best_score > t.best_score)
    )::bigint as hotdogs_rank,
    (select count(*) from public.players)::bigint as total_players;
$$;
