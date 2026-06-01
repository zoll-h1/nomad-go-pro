import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../src/theme';
import { QCText } from '../src/components/ui/Text';
import { Card } from '../src/components/ui/Card';
import { Pill } from '../src/components/ui/Badge';
import { ProgressBar } from '../src/components/ui/ProgressBar';
import { fetchLeaderboard, fetchCityRivalry } from '../src/lib/data';
import { usePlayerStore } from '../src/stores/playerStore';
import { useSettingsStore } from '../src/stores/settingsStore';

type Row = { username: string; xp: number; city: string };
type Range = 'today' | 'week' | 'all';
type CityTab = string | '*';

const CITY_TABS_FALLBACK: CityTab[] = ['Almaty', 'Astana', 'Bishkek', '*'];

export default function LeaderboardScreen() {
  const city = useSettingsStore((s) => s.city);
  const setCity = useSettingsStore((s) => s.setCity);
  const profile = usePlayerStore((s) => s.profile);
  const [range, setRange] = useState<Range>('all');
  const [activeCity, setActiveCity] = useState<CityTab>(city);
  const [rows, setRows] = useState<Row[]>([]);
  const [rivalry, setRivalry] = useState<Array<{ city: string; total_xp: number; players: number }>>([]);

  useEffect(() => {
    fetchCityRivalry().then(setRivalry).catch(() => undefined);
  }, []);

  useEffect(() => {
    fetchLeaderboard(activeCity, range).then((list) => {
      const combined: Row[] = [
        ...list,
        ...(activeCity === profile.city || activeCity === '*'
          ? [{ username: profile.username, xp: profile.xp, city: profile.city }]
          : []),
      ]
        .sort((a, b) => b.xp - a.xp)
        .slice(0, 20);
      setRows(combined);
    });
  }, [activeCity, range, profile.username, profile.xp, profile.city]);

  const cities = useMemo<CityTab[]>(() => {
    const set = new Set<string>(CITY_TABS_FALLBACK.filter((c) => c !== '*'));
    for (const r of rivalry) set.add(r.city);
    set.add(profile.city);
    return [...Array.from(set), '*'];
  }, [rivalry, profile.city]);

  const topCity = rivalry[0];
  const myCity = rivalry.find((r) => r.city === profile.city);
  const rivalCity =
    rivalry.find((r) => r.city !== profile.city) ?? topCity ?? null;
  const ratio =
    myCity && rivalCity && rivalCity.total_xp > 0
      ? myCity.total_xp / (myCity.total_xp + rivalCity.total_xp)
      : 0.5;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <QCText variant="h1">Leaderboard</QCText>
        <QCText variant="bodySm" color="textMuted">
          Top players · City rivalry · {range.toUpperCase()}
        </QCText>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}
        style={{ flexGrow: 0, marginBottom: spacing.sm }}
      >
        {cities.map((c) => {
          const label = c === '*' ? 'ALL CITIES' : c.toUpperCase();
          const isActive = activeCity === c;
          return (
            <Pressable
              key={String(c)}
              onPress={() => {
                setActiveCity(c);
                if (c !== '*') setCity(c);
              }}
            >
              <Pill
                label={label}
                color={isActive ? colors.primary : colors.bgElevated}
                textColor={isActive ? colors.text : colors.textMuted}
              />
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.tabsRow}>
        {(['today', 'week', 'all'] as Range[]).map((r) => (
          <Pressable key={r} onPress={() => setRange(r)}>
            <Pill
              label={r.toUpperCase()}
              color={range === r ? colors.primary : colors.bgElevated}
              textColor={range === r ? colors.text : colors.textMuted}
            />
          </Pressable>
        ))}
      </View>

      {myCity && rivalCity && (
        <Card style={{ marginHorizontal: spacing.lg, marginBottom: spacing.sm }}>
          <QCText variant="caption" color="textMuted">CITY VS CITY RIVALRY</QCText>
          <View style={styles.rivalryRow}>
            <View style={{ flex: 1 }}>
              <QCText variant="h2">{myCity.city}</QCText>
              <QCText variant="caption" color="textMuted">{myCity.players} players</QCText>
            </View>
            <QCText variant="h2" color="xp">
              {myCity.total_xp.toLocaleString()}
            </QCText>
          </View>
          <View style={{ marginVertical: spacing.sm }}>
            <ProgressBar value={ratio} />
          </View>
          <View style={styles.rivalryRow}>
            <View style={{ flex: 1 }}>
              <QCText variant="h2">{rivalCity.city}</QCText>
              <QCText variant="caption" color="textMuted">{rivalCity.players} players</QCText>
            </View>
            <QCText variant="h2" color="accent">
              {rivalCity.total_xp.toLocaleString()}
            </QCText>
          </View>
          <QCText variant="caption" color="textDim" style={{ marginTop: spacing.xs }}>
            {ratio > 0.5
              ? `${myCity.city} leads by ${Math.abs(myCity.total_xp - rivalCity.total_xp).toLocaleString()} XP. Don't slip.`
              : `${rivalCity.city} leads by ${Math.abs(rivalCity.total_xp - myCity.total_xp).toLocaleString()} XP. Walk faster.`}
          </QCText>
        </Card>
      )}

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
  rivalryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
});
