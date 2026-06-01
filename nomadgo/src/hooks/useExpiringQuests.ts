/**
 * Periodically re-evaluates which quests in the nearby list are
 * "expiring soon" so map pins can render a red border / countdown.
 *
 * Returns:
 *   - urgentIds: set of quest ids whose expires_at is within `warningMinutes`,
 *   - minutesLeft(id): minutes remaining (rounded down), or null if no expiry,
 *   - countdownLabel(id): pretty short string for the UI ("12m left", "5h left").
 */
import { useEffect, useMemo, useState } from 'react';
import { Quest } from '../types';

const TICK_MS = 30_000;

export function useExpiringQuests(quests: Quest[], warningMinutes = 30) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const handle = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(handle);
  }, []);

  const data = useMemo(() => {
    const urgentIds = new Set<string>();
    const minutesById = new Map<string, number>();
    for (const q of quests) {
      if (!q.expires_at) continue;
      const ms = new Date(q.expires_at).getTime() - now;
      const min = Math.floor(ms / 60_000);
      minutesById.set(q.id, min);
      if (min >= 0 && min <= warningMinutes) urgentIds.add(q.id);
    }
    return { urgentIds, minutesById };
  }, [quests, now, warningMinutes]);

  const minutesLeft = (id: string): number | null => data.minutesById.get(id) ?? null;
  const isUrgent = (id: string): boolean => data.urgentIds.has(id);
  const countdownLabel = (id: string): string | null => {
    const m = data.minutesById.get(id);
    if (m == null) return null;
    if (m < 0) return 'EXPIRED';
    if (m < 60) return `${m}m left`;
    const h = Math.floor(m / 60);
    return `${h}h left`;
  };

  return { ...data, minutesLeft, isUrgent, countdownLabel };
}
