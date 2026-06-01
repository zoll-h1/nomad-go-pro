import { useEffect, useRef } from 'react';
import { Quest } from '../types';
import { distanceMeters } from '../lib/distance';
import { notifyBossUnlocked, notifyQuestNearby } from '../lib/notifications';
import { useSettingsStore } from '../stores/settingsStore';

const NEARBY_RADIUS_M = 150;
const BOSS_NEARBY_COMPLETIONS_THRESHOLD = 5;
const BOSS_PROXIMITY_M = 500;
const CHECK_INTERVAL_MS = 8000;
const MIN_MOVE_M = 40;

interface UseProximityNotificationsArgs {
  player: { lat: number; lng: number };
  quests: Quest[];
  completedQuestIds: string[];
}

export function useProximityNotifications({
  player,
  quests,
  completedQuestIds,
}: UseProximityNotificationsArgs) {
  const firedNearby = useRef<Set<string>>(new Set());
  const firedBoss = useRef<Set<string>>(new Set());
  const lastPlayer = useRef(player);
  const enabled = useSettingsStore((s) => s.notificationsEnabled);

  useEffect(() => {
    if (!enabled || quests.length === 0) return;

    const tick = () => {
      const moved = distanceMeters(
        player.lat,
        player.lng,
        lastPlayer.current.lat,
        lastPlayer.current.lng,
      );
      if (moved < MIN_MOVE_M) return;
      lastPlayer.current = player;

      for (const q of quests) {
        const dist = distanceMeters(player.lat, player.lng, q.lat, q.lng);

        if (q.type !== 'boss') {
          if (dist <= NEARBY_RADIUS_M && !firedNearby.current.has(q.id)) {
            firedNearby.current.add(q.id);
            void notifyQuestNearby(q);
          }
        } else {
          let nearbyCompleted = 0;
          for (const otherId of completedQuestIds) {
            const other = quests.find((x) => x.id === otherId);
            if (!other) continue;
            if (distanceMeters(other.lat, other.lng, q.lat, q.lng) <= BOSS_PROXIMITY_M) {
              nearbyCompleted += 1;
            }
          }
          if (nearbyCompleted >= BOSS_NEARBY_COMPLETIONS_THRESHOLD && !firedBoss.current.has(q.id)) {
            firedBoss.current.add(q.id);
            void notifyBossUnlocked(q);
          }
        }
      }
    };

    tick();
    const handle = setInterval(tick, CHECK_INTERVAL_MS);
    return () => clearInterval(handle);
  }, [player.lat, player.lng, quests, completedQuestIds, enabled]);
}
