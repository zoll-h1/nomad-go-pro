-- Row-Level Security policies.

alter table profiles enable row level security;
alter table quests enable row level security;
alter table quest_completions enable row level security;
alter table active_quests enable row level security;
alter table badges enable row level security;

-- profiles: anyone can read public fields, you can only update your own row.
create policy "profiles_select_all"
  on profiles for select using (true);

create policy "profiles_update_self"
  on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles_insert_self"
  on profiles for insert
  with check (auth.uid() = id);

-- quests: world-readable, only Level 10+ can create.
create policy "quests_select_all"
  on quests for select using (true);

create policy "quests_insert_level10"
  on quests for insert
  with check (
    auth.uid() = created_by
    and exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.level >= 10
    )
  );

-- completions: each user can read + write only their own.
create policy "qc_self"
  on quest_completions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "active_self"
  on active_quests for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "badges_select_all"
  on badges for select using (true);

create policy "badges_insert_self"
  on badges for insert with check (auth.uid() = user_id);
