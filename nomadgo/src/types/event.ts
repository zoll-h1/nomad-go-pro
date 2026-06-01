import { Quest } from './quest';

export interface SeasonalEvent {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  city: string | null;
  chaos_pack: boolean;
  quests?: Quest[];
}
