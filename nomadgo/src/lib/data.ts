/**
 * Data layer. Wraps every Supabase call so the rest of the app doesn't have
 * to know whether we're talking to a real backend or the in-memory mock.
 *
 * When env vars (EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_ANON_KEY)
 * are present, all calls go to Supabase RPCs / tables. Otherwise we serve
 * deterministic data from the in-memory mocks so the demo works offline.
 */
import { hasSupabase } from './env';
import { supabase } from './supabase';
import { distanceMeters } from './distance';
import {
  Quest,
  Profile,
  QuestCompletion,
  ActiveQuest,
  QuestType,
  QuestDifficulty,
  QUEST_XP,
  QUEST_DIFFICULTY_BY_TYPE,
} from '../types';
import { MOCK_QUESTS, MOCK_LEADERBOARD } from '../mocks/quests';

export const isMockMode = !hasSupabase;

// ---------------------------------------------------------------------------
// Quests
// ---------------------------------------------------------------------------

export async function fetchNearbyQuests(
  lat: number,
  lng: number,
  radiusKm: number,
  excludeCompletedIds: string[] = [],
): Promise<Quest[]> {
  if (isMockMode) {
    // Offline demo: always show Bishkek seed quests (player may be on real GPS far away).
    const list = MOCK_QUESTS.filter((q) => !excludeCompletedIds.includes(q.id)).sort(
      (a, b) =>
        distanceMeters(lat, lng, a.lat, a.lng) - distanceMeters(lat, lng, b.lat, b.lng),
    );
    return list;
  }
  const { data, error } = await supabase.rpc('nearby_quests', {
    lat,
    lng,
    radius_km: radiusKm,
  });
  if (error) {
    // Empty Supabase / network — fall back so the map is never blank.
    return MOCK_QUESTS.filter((q) => !excludeCompletedIds.includes(q.id));
  }
  const rows = (data ?? []) as Quest[];
  if (rows.length === 0) {
    return MOCK_QUESTS.filter((q) => !excludeCompletedIds.includes(q.id));
  }
  return rows;
}

export async function fetchAllQuests(): Promise<Quest[]> {
  if (isMockMode) return MOCK_QUESTS;
  const { data, error } = await supabase.from('quests').select('*');
  if (error) throw error;
  return (data ?? []) as Quest[];
}

export async function fetchQuestById(id: string): Promise<Quest | null> {
  if (isMockMode) {
    return MOCK_QUESTS.find((q) => q.id === id) ?? null;
  }
  const { data, error } = await supabase.from('quests').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Quest | null) ?? null;
}

// ---------------------------------------------------------------------------
// Active quests
// ---------------------------------------------------------------------------

export async function acceptQuest(userId: string, questId: string): Promise<ActiveQuest> {
  if (isMockMode) {
    return {
      user_id: userId,
      quest_id: questId,
      accepted_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      status: 'in_progress',
    };
  }
  // accept_quest RPC reads auth.uid() server-side; we pass only the quest_id.
  const { data, error } = await supabase.rpc('accept_quest', {
    quest_id: questId,
  });
  if (error) throw error;
  return data as ActiveQuest;
}

// ---------------------------------------------------------------------------
// Completion
// ---------------------------------------------------------------------------

export async function completeQuest(
  userId: string,
  questId: string,
  proofUrl: string | null = null,
): Promise<QuestCompletion> {
  if (isMockMode) {
    const quest = MOCK_QUESTS.find((q) => q.id === questId);
    return {
      id: `c_${Date.now()}`,
      user_id: userId,
      quest_id: questId,
      completed_at: new Date().toISOString(),
      proof_url: proofUrl,
      xp_earned: quest?.xp_reward ?? 50,
      multiplier: 1,
    };
  }
  const { data, error } = await supabase.rpc('complete_quest', {
    quest_id: questId,
    proof_url: proofUrl,
  });
  if (error) throw error;
  return data as QuestCompletion;
}

/**
 * Award XP outside the normal quest completion flow (e.g. team quest role
 * verification, AI grading bonus, seasonal event bonus). Mock mode returns
 * the new running total; production mode lets the RPC update profiles.
 */
export async function awardXp(
  userId: string,
  amount: number,
  multiplier = 1,
): Promise<number> {
  if (isMockMode) {
    return Math.round(amount * multiplier);
  }
  const { data, error } = await supabase.rpc('award_xp', {
    uid: userId,
    amount,
    multiplier,
  });
  if (error) throw error;
  return data as number;
}

// ---------------------------------------------------------------------------
// Leaderboard
// ---------------------------------------------------------------------------

type LeaderboardRow = Pick<Profile, 'username' | 'xp' | 'city'>;

export async function fetchLeaderboard(
  city: string,
  range: 'today' | 'week' | 'all' = 'all',
): Promise<LeaderboardRow[]> {
  if (isMockMode) {
    return MOCK_LEADERBOARD.filter((row) => city === '*' || row.city === city);
  }
  const { data, error } = await supabase.rpc('get_leaderboard', {
    city,
    time_range: range,
  });
  if (error) throw error;
  // RPC returns { user_id, username, total_xp, rank, city } — normalize.
  type Row = { username: string; total_xp: number; city: string };
  return (data as Row[] | null ?? []).map((r) => ({
    username: r.username,
    xp: Number(r.total_xp ?? 0),
    city: r.city,
  }));
}

/**
 * Per-city aggregated leaderboard used by the City vs City rivalry card.
 * Returns total XP per city across all profiles.
 */
export async function fetchCityRivalry(): Promise<Array<{ city: string; total_xp: number; players: number }>> {
  if (isMockMode) {
    const cities = new Map<string, { total_xp: number; players: number }>();
    for (const row of MOCK_LEADERBOARD) {
      const c = cities.get(row.city) ?? { total_xp: 0, players: 0 };
      c.total_xp += row.xp;
      c.players += 1;
      cities.set(row.city, c);
    }
    // Add fake rival city so the demo shows two bars.
    cities.set('Astana', { total_xp: 41_320, players: 6 });
    cities.set('Bishkek', { total_xp: 22_180, players: 4 });
    return Array.from(cities.entries())
      .map(([city, v]) => ({ city, total_xp: v.total_xp, players: v.players }))
      .sort((a, b) => b.total_xp - a.total_xp);
  }
  const { data, error } = await supabase
    .from('leaderboard_view')
    .select('city, total_xp');
  if (error) throw error;
  type R = { city: string; total_xp: number };
  const cities = new Map<string, { total_xp: number; players: number }>();
  for (const r of (data as R[] | null) ?? []) {
    const c = cities.get(r.city) ?? { total_xp: 0, players: 0 };
    c.total_xp += Number(r.total_xp ?? 0);
    c.players += 1;
    cities.set(r.city, c);
  }
  return Array.from(cities.entries())
    .map(([city, v]) => ({ city, ...v }))
    .sort((a, b) => b.total_xp - a.total_xp);
}

// ---------------------------------------------------------------------------
// Quest creation
// ---------------------------------------------------------------------------

export interface CreateQuestInput {
  title: string;
  description: string;
  type: QuestType;
  lat: number;
  lng: number;
  xp?: number;
  difficulty?: QuestDifficulty;
  chaos?: boolean;
  prompt?: string | null;
  answer?: string | null;
  radius_meters?: number;
  expires_at?: string | null;
}

export async function createQuest(input: CreateQuestInput): Promise<Quest> {
  const xp = input.xp ?? QUEST_XP[input.type];
  const difficulty = input.difficulty ?? QUEST_DIFFICULTY_BY_TYPE[input.type];
  const chaos = input.chaos ?? false;
  const radius = input.radius_meters ?? 50;
  if (isMockMode) {
    const draft: Quest = {
      id: `q_user_${Date.now()}`,
      title: input.title,
      description: input.description,
      type: input.type,
      lat: input.lat,
      lng: input.lng,
      radius_meters: radius,
      xp_reward: xp,
      difficulty,
      chaos_mode: chaos,
      created_by: 'local-player',
      expires_at: input.expires_at ?? null,
      prompt: input.prompt ?? undefined,
      answer: input.answer ?? undefined,
    };
    // Append to the in-memory mock store so it shows up on the map immediately.
    MOCK_QUESTS.push(draft);
    return draft;
  }
  const { data, error } = await supabase.rpc('create_quest', {
    title: input.title,
    description: input.description,
    type: input.type,
    lat: input.lat,
    lng: input.lng,
    xp,
    difficulty,
    chaos,
    prompt: input.prompt ?? null,
    answer: input.answer ?? null,
    radius_meters: radius,
  });
  if (error) throw error;
  return data as Quest;
}

export async function bulkCreateQuests(inputs: CreateQuestInput[]): Promise<Quest[]> {
  const out: Quest[] = [];
  for (const i of inputs) {
    out.push(await createQuest(i));
  }
  return out;
}
