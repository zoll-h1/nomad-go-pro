/**
 * Social feed data layer + realtime subscription helper.
 *
 * The feed surfaces every quest completion as an activity row. In production
 * the rows come from a Postgres trigger (`trg_social_feed_on_completion`,
 * migration 008). In mock mode we synthesize rows from the player's own
 * completedQuestIds + the leaderboard names so the screen has content.
 */
import { hasSupabase } from './env';
import { supabase } from './supabase';
import { MOCK_QUESTS, MOCK_LEADERBOARD } from '../mocks/quests';

export interface FeedRow {
  id: string;
  user_id: string;
  username: string;
  quest_id: string;
  quest_title: string;
  xp_earned: number;
  posted_at: string;
  caption: string | null;
}

export interface FeedFilter {
  friendIds?: string[] | null;
}

function captionForQuest(title: string, chaos: boolean, type: string): string {
  if (type === 'boss') return 'Just defeated a boss quest.';
  if (chaos) return 'Did a chaos quest. Regrets pending.';
  return `Knocked out "${title}".`;
}

function mockFeed(): FeedRow[] {
  const rows: FeedRow[] = [];
  for (let i = 0; i < MOCK_LEADERBOARD.length; i++) {
    const player = MOCK_LEADERBOARD[i];
    const quest = MOCK_QUESTS[i % MOCK_QUESTS.length];
    rows.push({
      id: `mock_${i}`,
      user_id: player.username,
      username: player.username,
      quest_id: quest.id,
      quest_title: quest.title,
      xp_earned: quest.xp_reward,
      posted_at: new Date(Date.now() - i * 7 * 60_000).toISOString(),
      caption: captionForQuest(quest.title, quest.chaos_mode, quest.type),
    });
  }
  return rows;
}

export async function fetchSocialFeed(filter: FeedFilter = {}): Promise<FeedRow[]> {
  if (!hasSupabase) {
    const rows = mockFeed();
    if (filter.friendIds && filter.friendIds.length > 0) {
      return rows.filter((r) => filter.friendIds!.includes(r.user_id));
    }
    return rows;
  }
  const { data, error } = await supabase.rpc('get_social_feed', {
    limit_count: 30,
    friend_ids: filter.friendIds ?? null,
  });
  if (error) throw error;
  return (data as FeedRow[] | null) ?? [];
}

/**
 * Subscribe to realtime social_feed inserts. Returns an unsubscribe handle.
 * In mock mode this is a no-op.
 */
export function subscribeSocialFeed(onInsert: (row: FeedRow) => void): () => void {
  if (!hasSupabase) return () => undefined;
  const channel = supabase
    .channel('public:social_feed')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'social_feed' },
      (payload) => {
        const row = payload.new as Partial<FeedRow>;
        // We don't have username/quest_title without a join; the screen
        // re-fetches when it sees a new row so this is enough as a trigger.
        if (row.id) {
          onInsert({
            id: row.id,
            user_id: row.user_id ?? '',
            username: row.user_id ?? 'someone',
            quest_id: row.quest_id ?? '',
            quest_title: '',
            xp_earned: row.xp_earned ?? 0,
            posted_at: row.posted_at ?? new Date().toISOString(),
            caption: row.caption ?? null,
          });
        }
      },
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
