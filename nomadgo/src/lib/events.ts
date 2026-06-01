/**
 * Seasonal events data layer. Pulls from Supabase when configured,
 * falls back to a fixed pair of demo events otherwise.
 */
import { hasSupabase } from './env';
import { supabase } from './supabase';
import { SeasonalEvent } from '../types/event';
import { MOCK_QUESTS } from '../mocks/quests';
import { Quest } from '../types';

const MOCK_EVENTS: SeasonalEvent[] = [
  {
    id: 'mock_summer_series_2026',
    slug: 'summer-series-2026',
    title: 'Summer Series 2026',
    description: 'Five connected quests across Almaty. Complete them in order for the trophy.',
    starts_at: '2026-06-01T00:00:00Z',
    ends_at: '2026-09-01T00:00:00Z',
    city: 'Almaty',
    chaos_pack: false,
    quests: filterByTitle([
      'Scan the Fountain Plaque',
      'The Hidden Mural',
      'Skyline Snap',
      'Clocktower Cipher',
      'BOSS — Summer Series Finale',
    ]),
  },
  {
    id: 'mock_exam_week',
    slug: 'exam-week-chaos',
    title: 'Exam Week Chaos',
    description: 'A chaos pack for finals season. Pure absurdity, low effort, high XP.',
    starts_at: '2026-05-15T00:00:00Z',
    ends_at: '2026-06-15T00:00:00Z',
    city: 'Almaty',
    chaos_pack: true,
    quests: MOCK_QUESTS.filter((q) => q.chaos_mode),
  },
];

function filterByTitle(titles: string[]): Quest[] {
  return titles
    .map((t) => MOCK_QUESTS.find((q) => q.title === t))
    .filter((q): q is Quest => !!q);
}

export async function fetchActiveEvents(city: string): Promise<SeasonalEvent[]> {
  if (!hasSupabase) {
    return MOCK_EVENTS.filter((e) => !e.city || e.city === city);
  }
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('seasonal_events')
    .select('*, seasonal_event_quests(quest_id, quests(*))')
    .lte('starts_at', now)
    .gte('ends_at', now);
  if (error) throw error;
  type RawQuestRow = { quest_id: string; quests?: Quest | null };
  type RawEvent = SeasonalEvent & { seasonal_event_quests?: RawQuestRow[] | null };
  return ((data as RawEvent[] | null) ?? [])
    .filter((e) => !e.city || e.city === city)
    .map((e) => ({
      ...e,
      quests: (e.seasonal_event_quests ?? [])
        .map((row) => row.quests)
        .filter((q): q is Quest => !!q),
    }));
}
