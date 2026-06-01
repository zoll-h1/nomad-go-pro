/**
 * Teams data layer. When Supabase is configured we call the
 * `create_team`, `join_team`, `accept_team_quest`, `complete_team_quest_role`
 * RPCs from migration 007. Otherwise we manage everything in-memory so the
 * demo can show off team UI without a backend.
 */
import { hasSupabase } from './env';
import { supabase } from './supabase';
import { MOCK_QUESTS } from '../mocks/quests';
import {
  Team,
  TeamMember,
  TeamQuest,
  TeamQuestRole,
  DEFAULT_TEAM_ROLES,
} from '../types/team';

interface MockTeamRow {
  team: Team;
  members: TeamMember[];
  quests: TeamQuest[];
}

const mockTeams: Map<string, MockTeamRow> = new Map();

// Seed one demo team so the screens have content out of the box.
function seedMockTeams() {
  if (mockTeams.size > 0) return;
  const captainId = 'local-player';
  const teamId = 'team_demo_almaty_runners';
  const team: Team = {
    id: teamId,
    name: 'Almaty Runners',
    city: 'Almaty',
    created_by: captainId,
    created_at: new Date().toISOString(),
  };
  const members: TeamMember[] = [
    { team_id: teamId, user_id: captainId, username: 'street_rookie', role: 'captain', joined_at: new Date().toISOString() },
    { team_id: teamId, user_id: 'doge_walker_42', username: 'doge_walker_42', role: 'member', joined_at: new Date().toISOString() },
    { team_id: teamId, user_id: 'street_sensei', username: 'street_sensei', role: 'member', joined_at: new Date().toISOString() },
  ];
  const quest = MOCK_QUESTS.find((q) => q.type === 'boss') ?? MOCK_QUESTS[0];
  const tq: TeamQuest = {
    id: 'tq_demo_1',
    team_id: teamId,
    quest_id: quest.id,
    quest,
    status: 'in_progress',
    accepted_at: new Date().toISOString(),
    completed_at: null,
    roles: DEFAULT_TEAM_ROLES.map((r, i) => ({
      id: `tqr_${i}`,
      team_quest_id: 'tq_demo_1',
      role_name: r,
      user_id: i === 0 ? captainId : null,
      completed_at: i === 0 ? new Date().toISOString() : null,
      proof_url: null,
    })),
  };
  mockTeams.set(teamId, { team, members, quests: [tq] });
}
seedMockTeams();

export async function listTeams(city?: string): Promise<Team[]> {
  if (!hasSupabase) {
    return Array.from(mockTeams.values())
      .map((row) => row.team)
      .filter((t) => !city || t.city === city);
  }
  const q = supabase.from('teams').select('*').order('created_at', { ascending: false });
  if (city) q.eq('city', city);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Team[];
}

export async function getTeam(teamId: string): Promise<Team | null> {
  if (!hasSupabase) {
    return mockTeams.get(teamId)?.team ?? null;
  }
  const { data, error } = await supabase.from('teams').select('*').eq('id', teamId).maybeSingle();
  if (error) throw error;
  return (data as Team | null) ?? null;
}

export async function getTeamMembers(teamId: string): Promise<TeamMember[]> {
  if (!hasSupabase) return mockTeams.get(teamId)?.members ?? [];
  const { data, error } = await supabase
    .from('team_members')
    .select('team_id, user_id, role, joined_at, profiles(username)')
    .eq('team_id', teamId);
  if (error) throw error;
  type Row = {
    team_id: string;
    user_id: string;
    role: string;
    joined_at: string;
    profiles?: { username?: string } | null;
  };
  return ((data as Row[] | null) ?? []).map((r) => ({
    team_id: r.team_id,
    user_id: r.user_id,
    role: r.role,
    joined_at: r.joined_at,
    username: r.profiles?.username,
  }));
}

export async function getTeamQuests(teamId: string): Promise<TeamQuest[]> {
  if (!hasSupabase) return mockTeams.get(teamId)?.quests ?? [];
  const { data, error } = await supabase
    .from('team_quests')
    .select('*, quests(*), team_quest_roles(*)')
    .eq('team_id', teamId);
  if (error) throw error;
  type Row = TeamQuest & { quests?: TeamQuest['quest']; team_quest_roles?: TeamQuestRole[] };
  return ((data as Row[] | null) ?? []).map((row) => ({
    ...row,
    quest: row.quests,
    roles: row.team_quest_roles ?? [],
  }));
}

export async function createTeam(name: string, city: string): Promise<Team> {
  if (!hasSupabase) {
    const id = `team_${Date.now()}`;
    const team: Team = {
      id,
      name,
      city,
      created_by: 'local-player',
      created_at: new Date().toISOString(),
    };
    mockTeams.set(id, {
      team,
      members: [
        { team_id: id, user_id: 'local-player', username: 'street_rookie', role: 'captain', joined_at: new Date().toISOString() },
      ],
      quests: [],
    });
    return team;
  }
  const { data, error } = await supabase.rpc('create_team', { name, city });
  if (error) throw error;
  return data as Team;
}

export async function joinTeam(teamId: string, userId: string, username?: string): Promise<TeamMember> {
  if (!hasSupabase) {
    const row = mockTeams.get(teamId);
    if (!row) throw new Error('Team not found');
    if (!row.members.find((m) => m.user_id === userId)) {
      row.members.push({
        team_id: teamId,
        user_id: userId,
        username,
        role: 'member',
        joined_at: new Date().toISOString(),
      });
    }
    return row.members.find((m) => m.user_id === userId)!;
  }
  const { data, error } = await supabase.rpc('join_team', { team_id: teamId });
  if (error) throw error;
  return data as TeamMember;
}

export async function acceptTeamQuest(
  teamId: string,
  questId: string,
  roles: string[] = [...DEFAULT_TEAM_ROLES],
): Promise<TeamQuest> {
  if (!hasSupabase) {
    const row = mockTeams.get(teamId);
    if (!row) throw new Error('Team not found');
    const quest = MOCK_QUESTS.find((q) => q.id === questId);
    if (!quest) throw new Error('Quest not found');
    const tq: TeamQuest = {
      id: `tq_${Date.now()}`,
      team_id: teamId,
      quest_id: questId,
      quest,
      status: 'in_progress',
      accepted_at: new Date().toISOString(),
      completed_at: null,
      roles: roles.map((r, i) => ({
        id: `tqr_${Date.now()}_${i}`,
        team_quest_id: '',
        role_name: r,
        user_id: null,
        completed_at: null,
        proof_url: null,
      })),
    };
    tq.roles.forEach((r) => (r.team_quest_id = tq.id));
    row.quests.push(tq);
    return tq;
  }
  const { data, error } = await supabase.rpc('accept_team_quest', {
    team_id: teamId,
    quest_id: questId,
    roles,
  });
  if (error) throw error;
  return data as TeamQuest;
}

export async function completeTeamQuestRole(
  teamQuestId: string,
  roleName: string,
  userId: string,
  proofUrl: string | null = null,
): Promise<TeamQuestRole> {
  if (!hasSupabase) {
    for (const row of mockTeams.values()) {
      const tq = row.quests.find((q) => q.id === teamQuestId);
      if (!tq) continue;
      const role = tq.roles.find((r) => r.role_name === roleName);
      if (!role) continue;
      role.user_id = userId;
      role.completed_at = new Date().toISOString();
      role.proof_url = proofUrl;
      if (tq.roles.every((r) => r.completed_at)) {
        tq.status = 'completed';
        tq.completed_at = new Date().toISOString();
      }
      return role;
    }
    throw new Error('Role not found');
  }
  const { data, error } = await supabase.rpc('complete_team_quest_role', {
    team_quest_id: teamQuestId,
    role_name: roleName,
    proof_url: proofUrl,
  });
  if (error) throw error;
  return data as TeamQuestRole;
}
