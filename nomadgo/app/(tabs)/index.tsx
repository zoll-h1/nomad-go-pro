import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Pill } from '../../src/components/ui/Badge';
import { PlaceholderMap } from '../../src/components/map/PlaceholderMap';
import { MapboxMap } from '../../src/components/map/MapboxMap';
import { QuestDetailSheet } from '../../src/components/map/QuestDetailSheet';
import { hasMapbox } from '../../src/lib/env';
import { useLocationStore } from '../../src/stores/locationStore';
import { useQuestStore } from '../../src/stores/questStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { Quest } from '../../src/types';
import { fetchNearbyQuests } from '../../src/lib/data';
import { distanceMeters } from '../../src/lib/distance';
import { useLocation } from '../../src/hooks/useLocation';
import { useProximityNotifications } from '../../src/hooks/useProximityNotifications';

export default function MapScreen() {
  const router = useRouter();
  useLocation({ enabled: true });
  const player = useLocationStore((s) => ({ lat: s.lat, lng: s.lng }));
  const isMocked = useLocationStore((s) => s.isMocked);
  const nearby = useQuestStore((s) => s.nearby);
  const setNearby = useQuestStore((s) => s.setNearby);
  const setActive = useQuestStore((s) => s.setActive);
  const chaosMode = useSettingsStore((s) => s.chaosMode);
  const completedIds = usePlayerStore((s) => s.completedQuestIds);
  const profile = usePlayerStore((s) => s.profile);
  const [selected, setSelected] = useState<Quest | null>(null);

  useProximityNotifications({ player, quests: nearby, completedQuestIds: completedIds });

  useEffect(() => {
    let cancelled = false;
    fetchNearbyQuests(player.lat, player.lng, 5, completedIds)
      .then((list) => {
        if (cancelled) return;
        const filtered = chaosMode ? list : list.filter((q) => !q.chaos_mode);
        setNearby(filtered);
      })
      .catch((e) => console.warn('[map] fetchNearbyQuests', e));
    return () => {
      cancelled = true;
    };
  }, [player.lat, player.lng, chaosMode, completedIds, setNearby]);

  const onAccept = (quest: Quest) => {
    setSelected(null);
    setActive(quest, {
      user_id: profile.id,
      quest_id: quest.id,
      accepted_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      status: 'in_progress',
    });
    router.push(`/quest/${quest.id}`);
  };

  const selectedDist = selected
    ? distanceMeters(player.lat, player.lng, selected.lat, selected.lng)
    : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <QCText variant="h1">Map</QCText>
          <QCText variant="bodySm" color="textMuted">
            {nearby.length} quest{nearby.length === 1 ? '' : 's'} nearby - {profile.city}
          </QCText>
        </View>
        <View style={styles.headerRight}>
          <Pill
            label={isMocked ? 'GPS MOCK' : 'GPS LIVE'}
            color={isMocked ? colors.warning : colors.success}
            textColor="#0B1020"
          />
          <Pressable onPress={() => router.push('/leaderboard')} style={styles.iconBtn}>
            <QCText variant="caption">RANK</QCText>
          </Pressable>
        </View>
      </View>

      {hasMapbox ? (
        <MapboxMap
          player={player}
          quests={nearby}
          onPressQuest={(q) => setSelected(q)}
        />
      ) : (
        <PlaceholderMap
          player={player}
          quests={nearby}
          onPressQuest={(q) => setSelected(q)}
        />
      )}

      <View style={styles.fab}>
        <Pressable
          onPress={() => router.push('/quest/create')}
          style={styles.fabBtn}
        >
          <QCText variant="h2" style={{ color: colors.text }}>
            +
          </QCText>
        </Pressable>
      </View>

      <QuestDetailSheet
        quest={selected}
        distanceM={selectedDist}
        onClose={() => setSelected(null)}
        onAccept={onAccept}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fab: {
    position: 'absolute',
    bottom: 110,
    right: spacing.lg,
  },
  fabBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryDark,
  },
});
