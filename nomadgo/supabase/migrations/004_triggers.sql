-- Level-up + badge award triggers fire after every quest_completion insert.

create or replace function trg_award_badges_on_completion()
returns trigger
language plpgsql security definer
as $$
declare
  total_completions integer;
  chaos_count integer;
  photo_count integer;
  puzzle_count integer;
  social_count integer;
  boss_count integer;
begin
  -- first_quest badge
  select count(*) into total_completions
    from quest_completions where user_id = new.user_id;
  if total_completions = 1 then
    insert into badges (user_id, badge_type) values (new.user_id, 'first_quest')
      on conflict do nothing;
  end if;

  -- per-type milestone badges
  select count(*) into chaos_count
    from quest_completions c join quests q on q.id = c.quest_id
    where c.user_id = new.user_id and q.chaos_mode;
  if chaos_count >= 5 then
    insert into badges (user_id, badge_type) values (new.user_id, 'chaos_master')
      on conflict do nothing;
  end if;

  select count(*) into photo_count
    from quest_completions c join quests q on q.id = c.quest_id
    where c.user_id = new.user_id and q.type = 'photo';
  if photo_count >= 10 then
    insert into badges (user_id, badge_type) values (new.user_id, 'photo_pro')
      on conflict do nothing;
  end if;

  select count(*) into puzzle_count
    from quest_completions c join quests q on q.id = c.quest_id
    where c.user_id = new.user_id and q.type = 'puzzle';
  if puzzle_count >= 10 then
    insert into badges (user_id, badge_type) values (new.user_id, 'puzzle_sage')
      on conflict do nothing;
  end if;

  select count(*) into social_count
    from quest_completions c join quests q on q.id = c.quest_id
    where c.user_id = new.user_id and q.type = 'social';
  if social_count >= 5 then
    insert into badges (user_id, badge_type) values (new.user_id, 'social_butterfly')
      on conflict do nothing;
  end if;

  select count(*) into boss_count
    from quest_completions c join quests q on q.id = c.quest_id
    where c.user_id = new.user_id and q.type = 'boss';
  if boss_count >= 1 then
    insert into badges (user_id, badge_type) values (new.user_id, 'boss_slayer')
      on conflict do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists qc_badge_trigger on quest_completions;
create trigger qc_badge_trigger
  after insert on quest_completions
  for each row execute function trg_award_badges_on_completion();

-- Level milestones (Urban Scout / City Hunter / District Legend)
create or replace function trg_award_level_badges()
returns trigger
language plpgsql security definer
as $$
begin
  if new.level >= 5 then
    insert into badges (user_id, badge_type) values (new.id, 'urban_scout')
      on conflict do nothing;
  end if;
  if new.level >= 10 then
    insert into badges (user_id, badge_type) values (new.id, 'city_hunter')
      on conflict do nothing;
  end if;
  if new.level >= 20 then
    insert into badges (user_id, badge_type) values (new.id, 'district_legend')
      on conflict do nothing;
  end if;
  if new.streak >= 7 then
    insert into badges (user_id, badge_type) values (new.id, 'streak_7')
      on conflict do nothing;
  end if;
  if new.streak >= 14 then
    insert into badges (user_id, badge_type) values (new.id, 'streak_14')
      on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists profile_level_trigger on profiles;
create trigger profile_level_trigger
  after update of level, streak on profiles
  for each row execute function trg_award_level_badges();

-- Boss-quest unlock: once a user has completed 5 quests within 500m of a
-- candidate boss quest, mark the boss as "unlocked" for them. For the MVP
-- we expose unlocking as a view; clients can join against it.
create or replace view user_unlocked_bosses as
  select
    p.id as user_id,
    b.id as boss_quest_id
  from profiles p
  cross join lateral (
    select bq.* from quests bq
    where bq.type = 'boss'
      and (
        select count(*) from quest_completions c
        join quests q on q.id = c.quest_id
        where c.user_id = p.id
          and ST_DWithin(q.geom, bq.geom, 500)
      ) >= 5
  ) b;
