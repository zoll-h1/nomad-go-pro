import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../src/theme';
import { QCText } from '../src/components/ui/Text';
import { Card } from '../src/components/ui/Card';
import { Pill } from '../src/components/ui/Badge';
import { fetchLeaderboard } from '../src/lib/data';
import { usePlayerStore } from '../src/stores/playerStore';
import { useSettingsStore } from '../src/stores/settingsStore';

type Row = { username: string; xp: number; city: string };
type Range = 'today' | 'week' | 'all';

export default function LeaderboardScreen() {
  const city = useSettingsStore((s) => s.city);
  const profile = usePlayerStore((s) => s.profile);
  const [range, setRange] = useState<Range>('all');
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    fetchLeaderboard(city, range).then((list) => {
      const combined: Row[] = [
        ...list,
        { username: profile.username, xp: profile.xp, city: profile.city },
      ]
        .sort((a, b) => b.xp - a.xp)
        .slice(0, 10);
      setRows(combined);
    });
  }, [city, range, profile.username, profile.xp, profile.city]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <QCText variant="h1">Leaderboard</QCText>
        <QCText variant="bodySm" color="textMuted">
          Top 10 in {city}
        </QCText>
      </View>

      <View style={styles.tabsRow}>
        {(['today', 'week', 'all'] as Range[]).map((r) => (
          <Pill
            key={r}
            label={r.toUpperCase()}
            color={range === r ? colors.primary : colors.bgElevated}
            textColor={range === r ? colors.text : colors.textMuted}
          />
        ))}
      </View>

      <FlatList
        data={rows}
        keyExtractor={(item, idx) => `${item.username}-${idx}`}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
        renderItem={({ item, index }) => {
          const isYou = item.username === profile.username;
          return (
            <Card style={{ padding: spacing.md }}>
              <View style={styles.row}>
                <View style={[styles.rankBubble, index < 3 && { backgroundColor: colors.gold }]}>
                  <QCText
                    variant="body"
                    style={{ color: index < 3 ? '#0B1020' : colors.text }}
                  >
                    {index + 1}
                  </QCText>
                </View>
                <View style={{ flex: 1 }}>
                  <QCText variant="h2" color={isYou ? 'xp' : 'text'}>
                    {item.username}
                    {isYou && '  (you)'}
                  </QCText>
                  <QCText variant="caption" color="textMuted">
                    {item.city}
                  </QCText>
                </View>
                <QCText variant="h2" color="xp">
                  {item.xp.toLocaleString()}
                </QCText>
              </View>
            </Card>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { padding: spacing.lg },
  tabsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rankBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
});
