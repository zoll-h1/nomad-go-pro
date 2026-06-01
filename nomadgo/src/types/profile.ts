export interface Profile {
  id: string;
  username: string;
  avatar_url: string | null;
  xp: number;
  level: number;
  streak: number;
  last_quest_at: string | null;
  city: string;
}

export interface RankInfo {
  level: number;
  title: string;
  xpRequired: number;
  perk: string;
}

/**
 * Level + perk table from doc Section 2.2.
 */
export const RANKS: RankInfo[] = [
  { level: 1, title: 'Street Rookie', xpRequired: 0, perk: 'Basic quests visible on map' },
  { level: 5, title: 'Urban Scout', xpRequired: 500, perk: 'See quest hints before arrival' },
  { level: 10, title: 'City Hunter', xpRequired: 1_500, perk: 'Create custom quests for others' },
  { level: 20, title: 'District Legend', xpRequired: 5_000, perk: 'Unlock Boss Quests' },
  { level: 50, title: 'NomadGo Master', xpRequired: 25_000, perk: 'Hall of Fame + bragging rights' },
];

/**
 * Returns the level for a given total XP value.
 * Levels grow on a soft curve between the named ranks above.
 */
export function levelForXp(xp: number): number {
  // Smooth curve between named ranks: each named rank is a checkpoint;
  // intermediate levels are interpolated by xp / xpPerLevelInBand.
  const sorted = [...RANKS].sort((a, b) => a.xpRequired - b.xpRequired);
  let level = 1;
  for (let i = 0; i < sorted.length - 1; i++) {
    const lo = sorted[i];
    const hi = sorted[i + 1];
    if (xp >= hi.xpRequired) {
      level = hi.level;
      continue;
    }
    const bandLevels = hi.level - lo.level;
    const bandXp = hi.xpRequired - lo.xpRequired;
    const into = xp - lo.xpRequired;
    level = lo.level + Math.floor((into / bandXp) * bandLevels);
    return Math.max(1, level);
  }
  return level;
}

export function rankForLevel(level: number): RankInfo {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (level >= r.level) current = r;
  }
  return current;
}
