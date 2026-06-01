import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatDistanceToNowStrict } from 'date-fns';
import { colors, radius, spacing } from '../src/theme';
import { QCText } from '../src/components/ui/Text';
import { Card } from '../src/components/ui/Card';
import { Pill } from '../src/components/ui/Badge';
import { fetchSocialFeed, subscribeSocialFeed, FeedRow } from '../src/lib/social';
import { usePlayerStore } from '../src/stores/playerStore';
import { MOCK_LEADERBOARD } from '../src/mocks/quests';

type Filter = 'all' | 'friends';

export default function SocialFeedScreen() {
  const profile = usePlayerStore((s) => s.profile);
  const [rows, setRows] = useState<FeedRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  // For the demo we treat the top of the mock leaderboard as the player's "friends".
  const friendIds = MOCK_LEADERBOARD.slice(0, 3).map((p) => p.username);

  const load = async () => {
    setRefreshing(true);
    try {
      const data = await fetchSocialFeed({
        friendIds: filter === 'friends' ? friendIds : null,
      });
      setRows(data);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  useEffect(() => {
    const unsub = subscribeSocialFeed(() => {
      load();
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <QCText variant="h1">Feed</QCText>
        <QCText variant="bodySm" color="textMuted">
          Live activity from every quest completion. Realtime via Supabase.
        </QCText>
      </View>

      <View style={styles.tabs}>
        {(['all', 'friends'] as Filter[]).map((f) => (
          <Pressable key={f} onPress={() => setFilter(f)}>
            <Pill
              label={f.toUpperCase()}
              color={filter === f ? colors.primary : colors.bgElevated}
              textColor={filter === f ? colors.text : colors.textMuted}
            />
          </Pressable>
        ))}
      </View>

      <FlatList
        data={rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxxl }}
        refreshControl={<RefreshControl tintColor={colors.text} refreshing={refreshing} onRefresh={load} />}
        renderItem={({ item }) => {
          const isYou = item.username === profile.username;
          return (
            <Card>
              <View style={styles.row}>
                <View style={styles.avatar}>
                  <QCText variant="caption" style={{ color: '#0B1020' }}>
                    {item.username.slice(0, 2).toUpperCase()}
                  </QCText>
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <QCText variant="h2" color={isYou ? 'xp' : 'text'} numberOfLines={1}>
                    {item.username}
                    {isYou && '  (you)'}
                  </QCText>
                  <QCText variant="bodySm" color="textMuted" numberOfLines={2}>
                    {item.caption ?? 'Completed a quest.'}
                  </QCText>
                  <QCText variant="caption" color="textDim" style={{ marginTop: spacing.xs }}>
                    {item.quest_title ? `${item.quest_title} · ` : ''}
                    {formatDistanceToNowStrict(new Date(item.posted_at), { addSuffix: true })}
                  </QCText>
                </View>
                <Pill label={`+${item.xp_earned} XP`} color={colors.bgElevated} textColor={colors.xp} />
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <View style={{ padding: spacing.xl, alignItems: 'center' }}>
            <QCText color="textMuted">
              No activity yet. Complete a quest to seed your feed.
            </QCText>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
