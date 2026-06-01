import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, spacing } from '../../src/theme';
import { QCText, ScreenHeader, Skeleton } from '../../src/components/ui';
import { Pill } from '../../src/components/ui/Badge';
import { QuestCard } from '../../src/components/quest/QuestCard';
import { distanceMeters } from '../../src/lib/distance';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { useExpiringQuests } from '../../src/hooks/useExpiringQuests';
import { useQuestSync, filterQuestsByType } from '../../src/hooks/useQuestSync';
import { Quest, QuestType } from '../../src/types';

const FILTERS: Array<{ id: 'all' | QuestType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'scan', label: 'Scan' },
  { id: 'trivia', label: 'Trivia' },
  { id: 'photo', label: 'Photo' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'social', label: 'Social' },
  { id: 'boss', label: 'Boss' },
];

export default function QuestsFeedScreen() {
  const router = useRouter();
  const city = useSettingsStore((s) => s.city);
  const { visibleQuests, loading, refresh, lat, lng } = useQuestSync(50);
  const [filter, setFilter] = useState<'all' | QuestType>('all');
  const [refreshing, setRefreshing] = useState(false);
  const { countdownLabel } = useExpiringQuests(visibleQuests);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const filtered = useMemo(() => {
    const byType = filterQuestsByType(visibleQuests, filter);
    return byType
      .map((q) => ({
        q,
        distanceM: distanceMeters(lat, lng, q.lat, q.lng),
      }))
      .sort((a, b) => a.distanceM - b.distanceM);
  }, [visibleQuests, filter, lat, lng]);

  const renderItem = useCallback(
    ({ item }: { item: { q: Quest; distanceM: number } }) => (
      <View style={styles.cardWrap}>
        <QuestCard
          quest={item.q}
          distanceM={item.distanceM}
          urgencyLabel={countdownLabel(item.q.id)}
          onPress={() => router.push(`/quest/${item.q.id}`)}
        />
      </View>
    ),
    [countdownLabel, router],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Quests"
        subtitle={`${filtered.length} available in ${city}`}
      />

      {loading && filtered.length === 0 ? (
        <View style={styles.skeleton}>
          <Skeleton height={100} style={{ marginBottom: spacing.md }} />
          <Skeleton height={100} style={{ marginBottom: spacing.md }} />
          <Skeleton height={100} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.q.id}
          renderItem={renderItem}
          removeClippedSubviews
          maxToRenderPerBatch={8}
          windowSize={7}
          initialNumToRender={6}
          refreshControl={
            <RefreshControl
              tintColor={colors.primary}
              refreshing={refreshing}
              onRefresh={onRefresh}
            />
          }
          ListHeaderComponent={
            <View style={styles.filters}>
              {FILTERS.map((item) => (
                <Pressable key={item.id} onPress={() => setFilter(item.id)} hitSlop={6}>
                  <Pill
                    label={item.label}
                    color={filter === item.id ? colors.primary : colors.bgElevated}
                    textColor={filter === item.id ? colors.text : colors.textMuted}
                  />
                </Pressable>
              ))}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <QCText variant="h2">Nothing nearby</QCText>
              <QCText variant="body" color="textMuted" style={styles.emptyText}>
                Pull down to refresh or open the map to explore.
              </QCText>
            </View>
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    paddingTop: spacing.xs,
  },
  cardWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  listContent: {
    paddingBottom: spacing.xxxl,
  },
  empty: {
    padding: spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  skeleton: {
    padding: spacing.lg,
  },
});
