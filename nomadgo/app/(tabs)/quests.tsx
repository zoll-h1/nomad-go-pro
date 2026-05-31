import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Pill } from '../../src/components/ui/Badge';
import { QuestCard } from '../../src/components/quest/QuestCard';
import { fetchNearbyQuests } from '../../src/lib/data';
import { distanceMeters } from '../../src/lib/distance';
import { useLocationStore } from '../../src/stores/locationStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { Quest, QuestType } from '../../src/types';

const FILTERS: Array<{ id: 'all' | QuestType; label: string }> = [
  { id: 'all', label: 'ALL' },
  { id: 'scan', label: 'SCAN' },
  { id: 'trivia', label: 'TRIVIA' },
  { id: 'photo', label: 'PHOTO' },
  { id: 'puzzle', label: 'PUZZLE' },
  { id: 'social', label: 'SOCIAL' },
  { id: 'boss', label: 'BOSS' },
];

export default function QuestsFeedScreen() {
  const router = useRouter();
  const player = useLocationStore((s) => ({ lat: s.lat, lng: s.lng }));
  const completedIds = usePlayerStore((s) => s.completedQuestIds);
  const chaosMode = useSettingsStore((s) => s.chaosMode);
  const [filter, setFilter] = useState<'all' | QuestType>('all');
  const [quests, setQuests] = useState<Quest[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const list = await fetchNearbyQuests(player.lat, player.lng, 25, completedIds);
      setQuests(chaosMode ? list : list.filter((q) => !q.chaos_mode));
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.lat, player.lng, completedIds, chaosMode]);

  const filtered = useMemo(() => {
    return quests
      .filter((q) => filter === 'all' || q.type === filter)
      .map((q) => ({
        q,
        distanceM: distanceMeters(player.lat, player.lng, q.lat, q.lng),
      }))
      .sort((a, b) => a.distanceM - b.distanceM);
  }, [quests, filter, player.lat, player.lng]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <QCText variant="h1">Quest Feed</QCText>
        <QCText variant="bodySm" color="textMuted">
          {filtered.length} available - sorted by distance
        </QCText>
      </View>

      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
        style={{ flexGrow: 0, marginBottom: spacing.sm }}
        renderItem={({ item }) => (
          <Pressable onPress={() => setFilter(item.id)}>
            <Pill
              label={item.label}
              color={filter === item.id ? colors.primary : colors.bgElevated}
              textColor={filter === item.id ? colors.text : colors.textMuted}
            />
          </Pressable>
        )}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.q.id}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
            <QuestCard
              quest={item.q}
              distanceM={item.distanceM}
              onPress={() => router.push(`/quest/${item.q.id}`)}
            />
          </View>
        )}
        refreshControl={
          <RefreshControl tintColor={colors.text} refreshing={refreshing} onRefresh={load} />
        }
        ListEmptyComponent={
          <View style={{ padding: spacing.xl, alignItems: 'center' }}>
            <QCText color="textMuted">No quests in range. Walk a few blocks.</QCText>
          </View>
        }
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
});
