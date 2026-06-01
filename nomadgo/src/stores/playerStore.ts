import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Profile, levelForXp } from '../types';
import { BadgeType } from '../types/badge';
import { hasSupabase } from '../lib/env';
import { supabase } from '../lib/supabase';

interface PlayerState {
  profile: Profile;
  badges: BadgeType[];
  completedQuestIds: string[];
  /** Latest XP delta — consumed by the XP fly-up animation. */
  lastXpDelta: number;
  /** Latest level transition — when level increased, this carries the new value (else null). */
  lastLevelUp: number | null;
  /** Latest badge earned (consumed by the badge toast). */
  lastBadgeEarned: BadgeType | null;

  hydrateProfile: (patch: Partial<Profile>) => void;
  awardXp: (amount: number, multiplier?: number) => { newXp: number; leveledUp: boolean };
  markQuestComplete: (questId: string) => void;
  earnBadge: (type: BadgeType) => void;
  consumeXpDelta: () => void;
  consumeLevelUp: () => void;
  consumeBadgeToast: () => void;
  resetForDemo: () => void;
  /** Refresh local profile + badges from Supabase (called after auth + on focus). */
  syncFromRemote: () => Promise<void>;
}

const defaultProfile: Profile = {
  id: 'local-player',
  username: 'street_rookie',
  avatar_url: null,
  xp: 0,
  level: 1,
  streak: 0,
  last_quest_at: null,
  city: 'Bishkek',
};

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      profile: defaultProfile,
      badges: [],
      completedQuestIds: [],
      lastXpDelta: 0,
      lastLevelUp: null,
      lastBadgeEarned: null,

      hydrateProfile: (patch) =>
        set((s) => ({ profile: { ...s.profile, ...patch } })),

      awardXp: (amount, multiplier = 1) => {
        const current = get().profile;
        // Streak logic per doc Section 2.3: 1x/1.5x/2x/3x at days 1/3/7/14.
        const lastIso = current.last_quest_at;
        const last = lastIso ? new Date(lastIso) : null;
        const today = new Date();
        const daysSince = last
          ? Math.floor((today.setHours(0, 0, 0, 0) - new Date(last).setHours(0, 0, 0, 0)) / 86_400_000)
          : Infinity;
        const newStreak =
          daysSince === 0
            ? current.streak || 1
            : daysSince === 1
              ? (current.streak || 0) + 1
              : 1;
        const streakMult = newStreak >= 14 ? 3 : newStreak >= 7 ? 2 : newStreak >= 3 ? 1.5 : 1;
        const finalMult = multiplier * streakMult;
        const gained = Math.round(amount * finalMult);
        const newXp = current.xp + gained;
        const newLevel = levelForXp(newXp);
        const leveledUp = newLevel > current.level;
        set({
          profile: {
            ...current,
            xp: newXp,
            level: newLevel,
            streak: newStreak,
            last_quest_at: new Date().toISOString(),
          },
          lastXpDelta: gained,
          lastLevelUp: leveledUp ? newLevel : get().lastLevelUp,
        });
        if (!get().badges.includes('first_quest')) {
          get().earnBadge('first_quest');
        }
        if (newStreak >= 7 && !get().badges.includes('streak_7')) {
          get().earnBadge('streak_7');
        }
        if (newStreak >= 14 && !get().badges.includes('streak_14')) {
          get().earnBadge('streak_14');
        }
        return { newXp, leveledUp };
      },

      markQuestComplete: (questId) =>
        set((s) => ({
          completedQuestIds: s.completedQuestIds.includes(questId)
            ? s.completedQuestIds
            : [...s.completedQuestIds, questId],
        })),

      earnBadge: (type) =>
        set((s) =>
          s.badges.includes(type)
            ? s
            : {
                badges: [...s.badges, type],
                lastBadgeEarned: type,
              },
        ),

      consumeXpDelta: () => set({ lastXpDelta: 0 }),
      consumeLevelUp: () => set({ lastLevelUp: null }),
      consumeBadgeToast: () => set({ lastBadgeEarned: null }),

      resetForDemo: () =>
        set({
          profile: { ...defaultProfile, xp: 1450, level: 19, streak: 6, username: 'demo_legend' },
          completedQuestIds: [],
          badges: ['first_quest', 'urban_scout', 'city_hunter'],
          lastXpDelta: 0,
          lastLevelUp: null,
          lastBadgeEarned: null,
        }),

      syncFromRemote: async () => {
        if (!hasSupabase) return;
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const [{ data: prof }, { data: badgeRows }, { data: completions }] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
          supabase.from('badges').select('badge_type').eq('user_id', user.id),
          supabase.from('quest_completions').select('quest_id').eq('user_id', user.id),
        ]);
        if (prof) {
          set((s) => ({
            profile: {
              ...s.profile,
              id: prof.id as string,
              username: (prof.username as string) ?? s.profile.username,
              avatar_url: (prof.avatar_url as string | null) ?? null,
              xp: Number(prof.xp ?? 0),
              level: Number(prof.level ?? 1),
              streak: Number(prof.streak ?? 0),
              last_quest_at: (prof.last_quest_at as string | null) ?? null,
              city: (prof.city as string) ?? s.profile.city,
            },
          }));
        }
        if (badgeRows) {
          set({ badges: badgeRows.map((b) => b.badge_type as BadgeType) });
        }
        if (completions) {
          set({ completedQuestIds: completions.map((c) => c.quest_id as string) });
        }
      },
    }),
    {
      name: 'nomadgo:player',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        profile: state.profile,
        badges: state.badges,
        completedQuestIds: state.completedQuestIds,
      }),
    },
  ),
);
