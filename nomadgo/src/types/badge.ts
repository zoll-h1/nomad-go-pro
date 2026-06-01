export type BadgeType =
  | 'first_quest'
  | 'streak_7'
  | 'streak_14'
  | 'chaos_master'
  | 'photo_pro'
  | 'puzzle_sage'
  | 'social_butterfly'
  | 'boss_slayer'
  | 'urban_scout'
  | 'city_hunter'
  | 'district_legend';

export interface BadgeDefinition {
  type: BadgeType;
  title: string;
  description: string;
  emoji: string;
}

export interface Badge {
  id: string;
  user_id: string;
  badge_type: BadgeType;
  earned_at: string;
}

export const BADGES: Record<BadgeType, BadgeDefinition> = {
  first_quest: {
    type: 'first_quest',
    title: 'First Steps',
    description: 'Complete your first quest.',
    emoji: 'FIRST',
  },
  streak_7: {
    type: 'streak_7',
    title: 'Week-Long Warrior',
    description: 'Maintain a 7-day quest streak.',
    emoji: 'WK7',
  },
  streak_14: {
    type: 'streak_14',
    title: 'Two-Week Titan',
    description: 'Maintain a 14-day quest streak.',
    emoji: 'WK14',
  },
  chaos_master: {
    type: 'chaos_master',
    title: 'Chaos Master',
    description: 'Complete 5 chaos quests.',
    emoji: 'CHAOS',
  },
  photo_pro: {
    type: 'photo_pro',
    title: 'Photo Pro',
    description: 'Complete 10 photo quests.',
    emoji: 'PHOTO',
  },
  puzzle_sage: {
    type: 'puzzle_sage',
    title: 'Puzzle Sage',
    description: 'Complete 10 puzzle quests.',
    emoji: 'PUZL',
  },
  social_butterfly: {
    type: 'social_butterfly',
    title: 'Social Butterfly',
    description: 'Complete 5 social quests.',
    emoji: 'SOCI',
  },
  boss_slayer: {
    type: 'boss_slayer',
    title: 'Boss Slayer',
    description: 'Defeat your first Boss Quest.',
    emoji: 'BOSS',
  },
  urban_scout: {
    type: 'urban_scout',
    title: 'Urban Scout',
    description: 'Reach Level 5.',
    emoji: 'L5',
  },
  city_hunter: {
    type: 'city_hunter',
    title: 'City Hunter',
    description: 'Reach Level 10.',
    emoji: 'L10',
  },
  district_legend: {
    type: 'district_legend',
    title: 'District Legend',
    description: 'Reach Level 20.',
    emoji: 'L20',
  },
};
