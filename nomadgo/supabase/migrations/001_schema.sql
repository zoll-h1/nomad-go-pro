-- NomadGo schema. Maps verbatim to doc Section 3.3.
-- Run order: 001 -> 002 -> 003 -> 004 -> 005 -> seed.sql

create extension if not exists "uuid-ossp";
create extension if not exists postgis;

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  avatar_url text,
  xp integer not null default 0,
  level integer not null default 1,
  streak integer not null default 0,
  last_quest_at timestamptz,
  city text not null default 'Almaty',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- quests
-- ----------------------------------------------------------------------------
create type quest_type as enum ('scan', 'trivia', 'photo', 'puzzle', 'social', 'boss');
create type quest_difficulty as enum ('easy', 'medium', 'hard', 'legendary');

create table if not exists quests (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text not null,
  type quest_type not null,
  lat double precision not null,
  lng double precision not null,
  geom geography(Point, 4326) generated always as (
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography
  ) stored,
  radius_meters integer not null default 50,
  xp_reward integer not null,
  difficulty quest_difficulty not null,
  chaos_mode boolean not null default false,
  created_by uuid references profiles(id) on delete set null,
  expires_at timestamptz,
  prompt text,
  answer text,
  created_at timestamptz not null default now()
);
create index if not exists quests_geom_idx on quests using gist (geom);
create index if not exists quests_type_idx on quests (type);
create index if not exists quests_chaos_idx on quests (chaos_mode);

-- ----------------------------------------------------------------------------
-- quest_completions  (source of truth for XP)
-- ----------------------------------------------------------------------------
create table if not exists quest_completions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  quest_id uuid not null references quests(id) on delete cascade,
  completed_at timestamptz not null default now(),
  proof_url text,
  xp_earned integer not null,
  multiplier numeric(4, 2) not null default 1.0,
  unique (user_id, quest_id)
);
create index if not exists qc_user_idx on quest_completions (user_id);

-- ----------------------------------------------------------------------------
-- active_quests (in-progress, 2hr expiry)
-- ----------------------------------------------------------------------------
create type active_quest_status as enum ('in_progress', 'completed', 'failed', 'expired');

create table if not exists active_quests (
  user_id uuid not null references profiles(id) on delete cascade,
  quest_id uuid not null references quests(id) on delete cascade,
  accepted_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours'),
  status active_quest_status not null default 'in_progress',
  primary key (user_id, quest_id)
);

-- ----------------------------------------------------------------------------
-- badges
-- ----------------------------------------------------------------------------
create table if not exists badge_definitions (
  type text primary key,
  title text not null,
  description text not null,
  emoji text not null
);

create table if not exists badges (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  badge_type text not null references badge_definitions(type) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, badge_type)
);
create index if not exists badges_user_idx on badges (user_id);
