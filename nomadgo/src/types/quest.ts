export type QuestType = 'scan' | 'trivia' | 'photo' | 'puzzle' | 'social' | 'boss';

export type QuestDifficulty = 'easy' | 'medium' | 'hard' | 'legendary';

export interface Quest {
  id: string;
  title: string;
  description: string;
  type: QuestType;
  lat: number;
  lng: number;
  radius_meters: number;
  xp_reward: number;
  difficulty: QuestDifficulty;
  chaos_mode: boolean;
  created_by: string | null;
  expires_at: string | null;
  /** Trivia/puzzle question text */
  prompt?: string;
  /** Trivia/puzzle expected answer (case-insensitive trim) */
  answer?: string;
}

export interface ActiveQuest {
  user_id: string;
  quest_id: string;
  accepted_at: string;
  expires_at: string;
  status: 'in_progress' | 'completed' | 'failed' | 'expired';
}

export interface QuestCompletion {
  id: string;
  user_id: string;
  quest_id: string;
  completed_at: string;
  proof_url: string | null;
  xp_earned: number;
  multiplier: number;
}

/**
 * XP rewards per quest type, from doc Section 2.1.
 */
export const QUEST_XP: Record<QuestType, number> = {
  scan: 50,
  trivia: 100,
  photo: 150,
  puzzle: 200,
  social: 250,
  boss: 1000,
};

export const QUEST_DIFFICULTY_BY_TYPE: Record<QuestType, QuestDifficulty> = {
  scan: 'easy',
  trivia: 'medium',
  photo: 'medium',
  puzzle: 'hard',
  social: 'hard',
  boss: 'legendary',
};
