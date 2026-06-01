-- Week-2 Phase 15: seasonal events seed + social feed plumbing.
-- The base tables (`seasonal_events`, `seasonal_event_quests`, `social_feed`)
-- were created in 006_week2.sql; this migration only adds RPCs, triggers, and
-- a small amount of seed data.

-- ----------------------------------------------------------------------------
-- Social proofs table (Tier-2 social quest review queue).
-- Stored separately from quest_completions so XP awards stay deterministic.
-- ----------------------------------------------------------------------------
create table if not exists social_proofs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  quest_id uuid not null references quests(id) on delete cascade,
  proof_url text,
  honor_checked boolean not null default false,
  caption text,
  status text not null default 'pending_review',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table social_proofs enable row level security;
create policy if not exists "social_proofs_self" on social_proofs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Trigger: every completion fans out a row into social_feed.
-- ----------------------------------------------------------------------------
create or replace function trg_social_feed_on_completion()
returns trigger
language plpgsql security definer
as $$
declare
  q quests%rowtype;
begin
  select * into q from quests where id = new.quest_id;
  insert into social_feed (user_id, quest_id, xp_earned, caption)
  values (
    new.user_id,
    new.quest_id,
    new.xp_earned,
    case
      when q.type = 'boss' then 'Just defeated a boss quest.'
      when q.chaos_mode then 'Did a chaos quest. Regrets pending.'
      else 'Knocked out another quest.'
    end
  );
  return new;
end;
$$;

drop trigger if exists qc_social_feed on quest_completions;
create trigger qc_social_feed
  after insert on quest_completions
  for each row execute function trg_social_feed_on_completion();

-- ----------------------------------------------------------------------------
-- get_social_feed: recent completions, optionally restricted to friends.
-- Friends not modeled yet — pass an explicit user_id array to filter.
-- ----------------------------------------------------------------------------
create or replace function get_social_feed(
  limit_count integer default 30,
  friend_ids uuid[] default null
)
returns table (
  id uuid,
  user_id uuid,
  username text,
  quest_id uuid,
  quest_title text,
  xp_earned integer,
  posted_at timestamptz,
  caption text
)
language sql stable
as $$
  select
    sf.id,
    sf.user_id,
    p.username,
    sf.quest_id,
    q.title as quest_title,
    sf.xp_earned,
    sf.posted_at,
    sf.caption
  from social_feed sf
  join profiles p on p.id = sf.user_id
  join quests q on q.id = sf.quest_id
  where (friend_ids is null or sf.user_id = any(friend_ids))
  order by sf.posted_at desc
  limit limit_count;
$$;

-- ----------------------------------------------------------------------------
-- Seed: Summer Series 2026 (5 connected quests) + Exam Week chaos pack.
-- These are inserted into seasonal_events; the matching quests must exist in
-- the `quests` table. We attach by title to keep the seed idempotent.
-- ----------------------------------------------------------------------------

insert into seasonal_events (slug, title, description, starts_at, ends_at, city, chaos_pack)
values
  ('summer-series-2026', 'Summer Series 2026',
   'Five connected quests across Almaty. Complete them in order for the trophy.',
   '2026-06-01T00:00:00Z', '2026-09-01T00:00:00Z', 'Almaty', false),
  ('exam-week-chaos', 'Exam Week Chaos',
   'A chaos pack for finals season. Pure absurdity, low effort, high XP.',
   '2026-05-15T00:00:00Z', '2026-06-15T00:00:00Z', 'Almaty', true)
on conflict (slug) do nothing;

-- Attach quests by title-match. Safe if seed quests aren't loaded yet.
insert into seasonal_event_quests (event_id, quest_id)
select e.id, q.id
from seasonal_events e, quests q
where e.slug = 'summer-series-2026'
  and q.title in (
    'Scan the Fountain Plaque',
    'The Hidden Mural',
    'Skyline Snap',
    'Clocktower Cipher',
    'Boss: Summer Series Finale'
  )
on conflict do nothing;

insert into seasonal_event_quests (event_id, quest_id)
select e.id, q.id
from seasonal_events e, quests q
where e.slug = 'exam-week-chaos'
  and q.chaos_mode
on conflict do nothing;
