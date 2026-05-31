-- Materialized leaderboard view, refreshed on every completion.

create materialized view if not exists leaderboard_view as
  select
    p.id as user_id,
    p.username,
    p.city,
    coalesce(sum(c.xp_earned), 0) as total_xp,
    row_number() over (
      partition by p.city
      order by coalesce(sum(c.xp_earned), 0) desc
    ) as city_rank
  from profiles p
  left join quest_completions c on c.user_id = p.id
  group by p.id, p.username, p.city;

create index if not exists lb_city_idx on leaderboard_view (city);
create unique index if not exists lb_user_unique on leaderboard_view (user_id);

create or replace function refresh_leaderboard()
returns trigger
language plpgsql
as $$
begin
  refresh materialized view concurrently leaderboard_view;
  return new;
end;
$$;

drop trigger if exists qc_refresh_lb on quest_completions;
create trigger qc_refresh_lb
  after insert on quest_completions
  for each statement execute function refresh_leaderboard();
