import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocationStore } from '../stores/locationStore';
import { usePlayerStore } from '../stores/playerStore';
import { useQuestStore } from '../stores/questStore';
import { useSettingsStore } from '../stores/settingsStore';
import { Quest } from '../types';
import { distanceMeters } from '../lib/distance';

const RELOAD_MOVE_M = 400;

/** Load quests once, then only when completions/chaos change or player moves far. */
export function useQuestSync(radiusKm = 50) {
  const lat = useLocationStore((s) => s.lat);
  const lng = useLocationStore((s) => s.lng);
  const completedIds = usePlayerStore((s) => s.completedQuestIds);
  const chaosMode = useSettingsStore((s) => s.chaosMode);
  const nearby = useQuestStore((s) => s.nearby);
  const loadNearby = useQuestStore((s) => s.loadNearby);

  const [loading, setLoading] = useState(nearby.length === 0);
  const lastLoadRef = useRef<{ lat: number; lng: number } | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const visibleQuests = useMemo(
    () => (chaosMode ? nearby : nearby.filter((q) => !q.chaos_mode)),
    [nearby, chaosMode],
  );

  const sync = useCallback(
    async (latitude: number, longitude: number, force = false) => {
      const prev = lastLoadRef.current;
      const moved = prev
        ? distanceMeters(latitude, longitude, prev.lat, prev.lng)
        : Infinity;
      if (!force && moved < RELOAD_MOVE_M && nearby.length > 0) {
        return nearby;
      }
      setLoading(true);
      try {
        const list = await loadNearby(latitude, longitude, radiusKm, completedIds);
        lastLoadRef.current = { lat: latitude, lng: longitude };
        return list;
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [loadNearby, radiusKm, completedIds, nearby],
  );

  useEffect(() => {
    void sync(lat, lng, true);
  }, [completedIds.join(','), chaosMode]);

  useEffect(() => {
    const handle = setTimeout(() => {
      void sync(lat, lng, false);
    }, 350);
    return () => clearTimeout(handle);
  }, [lat, lng, sync]);

  const refresh = useCallback(() => sync(lat, lng, true), [sync, lat, lng]);

  return { visibleQuests, loading, refresh, lat, lng };
}

export function filterQuestsByType(quests: Quest[], type: 'all' | Quest['type']) {
  if (type === 'all') return quests;
  return quests.filter((q) => q.type === type);
}
