/**
 * Watches the player position relative to the nearby quest list and fires
 * local notifications when:
 *   - a non-boss quest pin first enters the 150 m radius ("quest nearby"),
 *   - a boss quest pin becomes available after 5 nearby completions ("boss unlocked").
 *
 * Notifications are one-shot per session per quest id so we don't spam.
 */
import { useEffect, useRef } from 'react';
import { Quest } from '../types';
import { distanceMeters } from '../lib/distance';
import { notifyBossUnlocked, notifyQuestNearby } from '../lib/notifications';
import { useSettingsStore } from '../stores/settingsStore';

const NEARBY_RADIUS_M = 150;
const BOSS_NEARBY_COMPLETIONS_THRESHOLD = 5;
const BOSS_PROXIMITY_M = 500;

interface UseProximityNotificationsArgs {
  player: { lat: number; lng: number };
  quests: Quest[];
  completedQuestIds: string[];
}

export function useProximityNotifications({ player, quests, completedQuestIds }: UseProximityNotificationsArgs) {
  const firedNearby = useRef<Set<string>>(new Set());
  const firedBoss = useRef<Set<string>>(new Set());
  const enabled = useSettingsStore((s) => s.notificationsEnabled);

  useEffect(() => {
    if (!enabled) return;

    for (const q of quests) {
      const dist = distanceMeters(player.lat, player.lng, q.lat, q.lng);

      if (q.type !== 'boss') {
        if (dist <= NEARBY_RADIUS_M && !firedNearby.current.has(q.id)) {
          firedNearby.current.add(q.id);
          void notifyQuestNearby(q);
        }
      } else {
        // Count completions within boss proximity.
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
  }, [player.lat, player.lng, quests, completedQuestIds, enabled]);
}
