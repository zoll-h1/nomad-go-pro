-- Week-2: team quest RPCs + role-level completion tracking.
-- Builds on the teams / team_members / team_quests tables introduced in 006.

-- Roles attached to a team quest. Multi-role quests require each role to
-- check in before the team completion fires.
create table if not exists team_quest_roles (
  id uuid primary key default uuid_generate_v4(),
  team_quest_id uuid not null references team_quests(id) on delete cascade,
  role_name text not null,
  user_id uuid references profiles(id) on delete set null,
  completed_at timestamptz,
  proof_url text,
  unique (team_quest_id, role_name)
);
create index if not exists tqr_team_quest_idx on team_quest_roles (team_quest_id);

-- RLS: team members can read/write their team's rows.
alter table teams enable row level security;
alter table team_members enable row level security;
alter table team_quests enable row level security;
alter table team_quest_roles enable row level security;

create policy if not exists "teams_select_all" on teams for select using (true);
create policy if not exists "teams_insert_self" on teams for insert with check (auth.uid() = created_by);

create policy if not exists "team_members_select" on team_members for select using (true);
create policy if not exists "team_members_self_or_team"
  on team_members for insert with check (auth.uid() = user_id);

create policy if not exists "team_quests_member_rw"
  on team_quests for all using (
    exists (
      select 1 from team_members tm
      where tm.team_id = team_quests.team_id and tm.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from team_members tm
      where tm.team_id = team_quests.team_id and tm.user_id = auth.uid()
    )
  );

create policy if not exists "team_quest_roles_member_rw"
  on team_quest_roles for all using (
    exists (
      select 1
      from team_quests tq
      join team_members tm on tm.team_id = tq.team_id
      where tq.id = team_quest_roles.team_quest_id and tm.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1
      from team_quests tq
      join team_members tm on tm.team_id = tq.team_id
      where tq.id = team_quest_roles.team_quest_id and tm.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- create_team: creates a team + adds the caller as the founding captain.
-- ----------------------------------------------------------------------------
create or replace function create_team(name text, city text)
returns teams
language plpgsql security definer
as $$
declare
  t teams%rowtype;
begin
  insert into teams (name, city, created_by)
  values (name, city, auth.uid())
  returning * into t;
  insert into team_members (team_id, user_id, role)
  values (t.id, auth.uid(), 'captain')
  on conflict do nothing;
  return t;
end;
$$;

-- ----------------------------------------------------------------------------
-- join_team: adds caller as a member if not already in.
-- ----------------------------------------------------------------------------
create or replace function join_team(team_id uuid)
returns team_members
language plpgsql security definer
as $$
declare
  m team_members%rowtype;
begin
  insert into team_members (team_id, user_id)
  values (team_id, auth.uid())
  on conflict (team_id, user_id) do update set joined_at = now()
  returning * into m;
  return m;
end;
$$;

-- ----------------------------------------------------------------------------
-- accept_team_quest: creates a team_quest record + seeds the role list.
-- ----------------------------------------------------------------------------
create or replace function accept_team_quest(
  team_id uuid,
  quest_id uuid,
  roles text[] default array['scout', 'mediator', 'finisher']
)
returns team_quests
language plpgsql security definer
as $$
declare
  tq team_quests%rowtype;
  r text;
begin
  insert into team_quests (team_id, quest_id)
  values (team_id, quest_id)
  on conflict (team_id, quest_id) do update
    set accepted_at = now(), status = 'in_progress', completed_at = null
  returning * into tq;
  -- Seed the role rows if they aren't already there.
  foreach r in array roles loop
    insert into team_quest_roles (team_quest_id, role_name)
    values (tq.id, r)
    on conflict (team_quest_id, role_name) do nothing;
  end loop;
  return tq;
end;
$$;

-- ----------------------------------------------------------------------------
-- complete_team_quest_role: marks a role as done. When the last role is
-- complete the parent team_quest flips to completed + each member is awarded
-- XP equal to the quest XP * 1.25 (collaboration bonus).
-- ----------------------------------------------------------------------------
create or replace function complete_team_quest_role(
  team_quest_id uuid,
  role_name text,
  proof_url text default null
)
returns team_quest_roles
language plpgsql security definer
as $$
declare
  r team_quest_roles%rowtype;
  remaining integer;
  tq team_quests%rowtype;
  q quests%rowtype;
  member record;
begin
  update team_quest_roles
    set user_id = auth.uid(),
        proof_url = complete_team_quest_role.proof_url,
        completed_at = now()
    where id = team_quest_id
       or (team_quest_roles.team_quest_id = complete_team_quest_role.team_quest_id
           and team_quest_roles.role_name = complete_team_quest_role.role_name)
  returning * into r;

  if not found then
    raise exception 'team_quest_role not found';
  end if;

  select count(*) into remaining
    from team_quest_roles
    where team_quest_roles.team_quest_id = r.team_quest_id
      and completed_at is null;

  if remaining = 0 then
    update team_quests set status = 'completed', completed_at = now()
      where id = r.team_quest_id
      returning * into tq;
    select * into q from quests where id = tq.quest_id;
    -- Award everyone in the team.
    for member in
      select tm.user_id from team_members tm where tm.team_id = tq.team_id
    loop
      perform award_xp(member.user_id, q.xp_reward, 1.25);
    end loop;
  end if;

  return r;
end;
$$;
