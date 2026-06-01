import { create } from 'zustand';
import { ActiveQuest, Quest } from '../types';
import {
  acceptQuest as acceptQuestRPC,
  completeQuest as completeQuestRPC,
  fetchNearbyQuests as fetchNearbyQuestsRPC,
  fetchAllQuests as fetchAllQuestsRPC,
  isMockMode,
} from '../lib/data';
import { MOCK_QUESTS } from '../mocks/quests';

interface QuestState {
  /** Quests visible on the map */
  nearby: Quest[];
  setNearby: (list: Quest[]) => void;
  /** Pull nearby quests through the data layer (Supabase or mock). */
  loadNearby: (
    lat: number,
    lng: number,
    radiusKm: number,
    excludeCompletedIds?: string[],
  ) => Promise<Quest[]>;
  loadAll: () => Promise<Quest[]>;

  /** The single quest currently being attempted (we keep it simple for MVP) */
  active: { quest: Quest; accepted: ActiveQuest } | null;
  setActive: (q: Quest | null, accepted?: ActiveQuest) => void;
  accept: (userId: string, quest: Quest) => Promise<ActiveQuest>;
  complete: (
    userId: string,
    questId: string,
    proofUrl?: string | null,
  ) => Promise<ReturnType<typeof completeQuestRPC> extends Promise<infer R> ? R : never>;
}

const initialNearby = isMockMode ? MOCK_QUESTS : [];

export const useQuestStore = create<QuestState>((set) => ({
  nearby: initialNearby,
  setNearby: (list) => set({ nearby: list }),
  loadNearby: async (lat, lng, radiusKm, excludeCompletedIds = []) => {
    const list = await fetchNearbyQuestsRPC(lat, lng, radiusKm, excludeCompletedIds);
    set({ nearby: list });
    return list;
  },
  loadAll: async () => {
    return await fetchAllQuestsRPC();
  },

  active: null,
  setActive: (q, accepted) =>
    set({
      active: q && accepted ? { quest: q, accepted } : null,
    }),
  accept: async (userId, quest) => {
    const accepted = await acceptQuestRPC(userId, quest.id);
    set({ active: { quest, accepted } });
    return accepted;
  },
  complete: async (userId, questId, proofUrl = null) => {
    const completion = await completeQuestRPC(userId, questId, proofUrl);
    set({ active: null });
    return completion;
  },
}));
