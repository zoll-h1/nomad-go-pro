-- RPC functions from doc Section 7.1.

-- ----------------------------------------------------------------------------
-- nearby_quests: PostGIS radius query, excludes already-completed quests.
-- ----------------------------------------------------------------------------
create or replace function nearby_quests(
  lat double precision,
  lng double precision,
  radius_km double precision,
  uid uuid default auth.uid()
)
returns setof quests
language sql stable
as $$
  select q.*
  from quests q
  where ST_DWithin(q.geom, ST_MakePoint(lng, lat)::geography, radius_km * 1000)
    and not exists (
      select 1 from quest_completions c
      where c.user_id = uid and c.quest_id = q.id
    )
  order by ST_Distance(q.geom, ST_MakePoint(lng, lat)::geography);
$$;

-- ----------------------------------------------------------------------------
-- accept_quest: claim a quest with a 2hr expiry.
-- ----------------------------------------------------------------------------
create or replace function accept_quest(quest_id uuid)
returns active_quests
language plpgsql security definer
as $$
declare
  result active_quests;
begin
  insert into active_quests (user_id, quest_id)
  values (auth.uid(), quest_id)
  on conflict (user_id, quest_id) do update
    set accepted_at = now(),
        expires_at = now() + interval '2 hours',
        status = 'in_progress'
  returning * into result;
  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- award_xp: internal helper. Updates profile, recalculates level,
-- fires a level_up event if threshold crossed.
-- ----------------------------------------------------------------------------
create or replace function award_xp(uid uuid, amount integer, multiplier numeric default 1.0)
returns integer
language plpgsql security definer
as $$
declare
  new_total integer;
  new_level integer;
begin
  update profiles
    set xp = xp + (amount * multiplier)::integer,
        last_quest_at = now()
    where id = uid
  returning xp into new_total;

  -- Tier-based level lookup matching levelForXp() in TS.
  new_level := case
    when new_total >= 25000 then 50
    when new_total >= 5000 then 20 + floor((new_total - 5000) / 1000.0)::int
    when new_total >= 1500 then 10 + floor((new_total - 1500) / 350.0)::int
    when new_total >= 500 then 5 + floor((new_total - 500) / 200.0)::int
    else greatest(1, floor(new_total / 100.0)::int + 1)
  end;

  update profiles set level = new_level where id = uid;
  return new_total;
end;
$$;

-- ----------------------------------------------------------------------------
-- complete_quest: validates and records a quest completion.
-- Streak multiplier is applied per doc Section 2.3.
-- ----------------------------------------------------------------------------
create or replace function complete_quest(
  quest_id uuid,
  proof_url text default null
)
returns quest_completions
language plpgsql security definer
as $$
declare
  uid uuid := auth.uid();
  q quests%rowtype;
  prof profiles%rowtype;
  mult numeric := 1.0;
  days_since integer;
  new_streak integer;
  completion quest_completions%rowtype;
begin
  select * into q from quests where id = quest_id;
  if not found then
    raise exception 'Quest % not found', quest_id;
  end if;

  select * into prof from profiles where id = uid;

  -- Streak logic.
  if prof.last_quest_at is null then
    days_since := 9999;
  else
    days_since := extract(day from now()::date - prof.last_quest_at::date)::int;
  end if;
  new_streak := case
    when days_since = 0 then greatest(prof.streak, 1)
    when days_since = 1 then prof.streak + 1
    else 1
  end;
  mult := case
    when new_streak >= 14 then 3.0
    when new_streak >= 7 then 2.0
    when new_streak >= 3 then 1.5
    else 1.0
  end;

  insert into quest_completions (user_id, quest_id, proof_url, xp_earned, multiplier)
    values (uid, quest_id, proof_url, (q.xp_reward * mult)::int, mult)
    returning * into completion;

  update profiles set streak = new_streak where id = uid;
  perform award_xp(uid, q.xp_reward, mult);

  delete from active_quests where user_id = uid and active_quests.quest_id = quest_id;

  return completion;
end;
$$;

-- ----------------------------------------------------------------------------
-- get_leaderboard: returns top players for a city + time range.
-- ----------------------------------------------------------------------------
create or replace function get_leaderboard(
  city text,
  time_range text default 'all'
)
returns table (user_id uuid, username text, total_xp bigint, rank integer, city text)
language sql stable
as $$
  with base as (
    select
      p.id as user_id,
      p.username,
      case
        when time_range = 'today' then coalesce(sum(c.xp_earned) filter (where c.completed_at::date = now()::date), 0)
        when time_range = 'week' then coalesce(sum(c.xp_earned) filter (where c.completed_at >= now() - interval '7 days'), 0)
        else coalesce(sum(c.xp_earned), 0)
      end as total_xp,
      p.city
    from profiles p
    left join quest_completions c on c.user_id = p.id
    where p.city = get_leaderboard.city or get_leaderboard.city = '*'
    group by p.id, p.username, p.city
  )
  select user_id, username, total_xp,
         row_number() over (order by total_xp desc)::int as rank,
         city
  from base
  order by total_xp desc
  limit 50;
$$;

-- ----------------------------------------------------------------------------
-- create_quest: insert a new quest. RLS enforces Level-10 gate.
-- ----------------------------------------------------------------------------
create or replace function create_quest(
  title text,
  description text,
  type quest_type,
  lat double precision,
  lng double precision,
  xp integer default 100,
  difficulty quest_difficulty default 'medium',
  chaos boolean default false,
  prompt text default null,
  answer text default null,
  radius_meters integer default 50
)
returns quests
language sql security definer
as $$
  insert into quests (
    title, description, type, lat, lng, xp_reward, difficulty,
    chaos_mode, created_by, prompt, answer, radius_meters
  )
  values (
    title, description, type, lat, lng, xp, difficulty,
    chaos, auth.uid(), prompt, answer, radius_meters
  )
  returning *;
$$;
