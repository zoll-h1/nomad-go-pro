-- Week-2 tables. Deferred for the 1-day demo but the schema is committed so
-- the architecture story is complete.

-- Teams + Team Quests
create table if not exists teams (
  id uuid primary key default uuid_generate_v4(),
  name text unique not null,
  city text not null,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists team_members (
  team_id uuid references teams(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table if not exists team_quests (
  id uuid primary key default uuid_generate_v4(),
  team_id uuid not null references teams(id) on delete cascade,
  quest_id uuid not null references quests(id) on delete cascade,
  status active_quest_status not null default 'in_progress',
  accepted_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (team_id, quest_id)
);

-- Quest expiry surface (push notification 15 min before expiry)
alter table quests add column if not exists urgency_minutes integer;

-- Seasonal Events
create table if not exists seasonal_events (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  city text,
  chaos_pack boolean not null default false
);

create table if not exists seasonal_event_quests (
  event_id uuid references seasonal_events(id) on delete cascade,
  quest_id uuid references quests(id) on delete cascade,
  primary key (event_id, quest_id)
);

-- Social Feed (populated by completion trigger)
create table if not exists social_feed (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  quest_id uuid not null references quests(id) on delete cascade,
  xp_earned integer not null,
  posted_at timestamptz not null default now(),
  caption text
);

create index if not exists feed_recent_idx on social_feed (posted_at desc);
