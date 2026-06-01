import { Quest } from './quest';

export interface Team {
  id: string;
  name: string;
  city: string;
  created_by: string | null;
  created_at: string;
}

export interface TeamMember {
  team_id: string;
  user_id: string;
  username?: string;
  role: string;
  joined_at: string;
}

export type TeamQuestStatus = 'in_progress' | 'completed' | 'failed' | 'expired';

export interface TeamQuestRole {
  id: string;
  team_quest_id: string;
  role_name: string;
  user_id: string | null;
  completed_at: string | null;
  proof_url: string | null;
}

export interface TeamQuest {
  id: string;
  team_id: string;
  quest_id: string;
  quest?: Quest;
  status: TeamQuestStatus;
  accepted_at: string;
  completed_at: string | null;
  roles: TeamQuestRole[];
}

export const DEFAULT_TEAM_ROLES = ['scout', 'mediator', 'finisher'] as const;
export type DefaultTeamRole = (typeof DEFAULT_TEAM_ROLES)[number];
