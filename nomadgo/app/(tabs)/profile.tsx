import React from 'react';
import { View, StyleSheet, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { BADGES, BadgeType } from '../../src/types/badge';
import { RANKS, rankForLevel } from '../../src/types';

export default function ProfileScreen() {
  const router = useRouter();
  const profile = usePlayerStore((s) => s.profile);
  const badges = usePlayerStore((s) => s.badges);
  const completed = usePlayerStore((s) => s.completedQuestIds.length);
  const resetForDemo = usePlayerStore((s) => s.resetForDemo);
  const chaosMode = useSettingsStore((s) => s.chaosMode);
  const toggleChaos = useSettingsStore((s) => s.toggleChaosMode);
  const useDemoLocation = useSettingsStore((s) => s.useDemoLocation);
  const toggleDemoLocation = useSettingsStore((s) => s.toggleDemoLocation);
  const adminMode = useSettingsStore((s) => s.adminMode);
  const setAdminMode = useSettingsStore((s) => s.setAdminMode);

  const rank = rankForLevel(profile.level);
  const next = RANKS.find((r) => r.xpRequired > profile.xp);
  const progress = next
    ? (profile.xp - rank.xpRequired) / (next.xpRequired - rank.xpRequired)
    : 1;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}>
        <View style={styles.headerRow}>
          <View style={styles.avatar}>
            <QCText variant="display">{profile.username.slice(0, 1).toUpperCase()}</QCText>
          </View>
          <View style={{ marginLeft: spacing.lg, flex: 1 }}>
            <QCText variant="h1">{profile.username}</QCText>
            <QCText variant="bodySm" color="textMuted">
              {rank.title} - {profile.city}
            </QCText>
          </View>
        </View>

        <Card style={{ marginTop: spacing.xl }}>
          <View style={styles.spaceBetween}>
            <QCText variant="caption" color="textMuted">
              LEVEL {profile.level}
            </QCText>
            <QCText variant="caption" color="textMuted">
              {next ? `${profile.xp} / ${next.xpRequired} XP` : 'MAX RANK'}
            </QCText>
          </View>
          <View style={{ marginTop: spacing.sm }}>
            <ProgressBar value={progress} />
          </View>
          <View style={[styles.statsRow, { marginTop: spacing.lg }]}>
            <Stat label="TOTAL XP" value={`${profile.xp}`} />
            <Stat label="STREAK" value={`${profile.streak}d`} />
            <Stat label="COMPLETED" value={`${completed}`} />
            <Stat label="BADGES" value={`${badges.length}`} />
          </View>
        </Card>

        <QCText variant="h2" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
          Badges
        </QCText>
        <View style={styles.badgeGrid}>
          {(Object.keys(BADGES) as BadgeType[]).map((type) => {
            const owned = badges.includes(type);
            return (
              <Card key={type} style={[styles.badgeCell, { opacity: owned ? 1 : 0.35 }]}>
                <View style={[styles.badgeIcon, { backgroundColor: owned ? colors.xp : colors.bgElevated }]}>
                  <QCText variant="caption" style={{ color: '#0B1020' }}>
                    {BADGES[type].emoji}
                  </QCText>
                </View>
                <QCText variant="bodySm" style={{ marginTop: spacing.sm, textAlign: 'center' }}>
                  {BADGES[type].title}
                </QCText>
              </Card>
            );
          })}
        </View>

        <QCText variant="h2" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
          Settings
        </QCText>
        <Card>
          <View style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <QCText variant="body">Chaos Mode</QCText>
              <QCText variant="bodySm" color="textMuted">
                Drop joke quests alongside real ones.
              </QCText>
            </View>
            <Switch
              value={chaosMode}
              onValueChange={toggleChaos}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={chaosMode ? colors.primary : colors.textMuted}
            />
          </View>
          <View style={[styles.settingRow, { marginTop: spacing.md }]}>
            <View style={{ flex: 1 }}>
              <QCText variant="body">Demo Location</QCText>
              <QCText variant="bodySm" color="textMuted">
                Drift around the seeded city center instead of using real GPS.
              </QCText>
            </View>
            <Switch
              value={useDemoLocation}
              onValueChange={toggleDemoLocation}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={useDemoLocation ? colors.warning : colors.textMuted}
            />
          </View>
          <View style={[styles.settingRow, { marginTop: spacing.md }]}>
            <View style={{ flex: 1 }}>
              <QCText variant="body">Admin Mode</QCText>
              <QCText variant="bodySm" color="textMuted">
                Reveals AI quest generation + team admin tools.
              </QCText>
            </View>
            <Switch
              value={adminMode}
              onValueChange={setAdminMode}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={adminMode ? colors.accent : colors.textMuted}
            />
          </View>
        </Card>

        <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
          <Button title="View Leaderboard" variant="secondary" onPress={() => router.push('/leaderboard')} />
          <Button title="Create a Quest" variant="secondary" onPress={() => router.push('/quest/create')} />
          <Button title="Set Demo State (Level 19)" variant="ghost" onPress={resetForDemo} />
        </View>

        <View style={{ marginTop: spacing.xl, alignItems: 'center' }}>
          <Pill label="NOMADGO v0.1 - MVP" color={colors.bgElevated} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <QCText variant="h2">{value}</QCText>
      <QCText variant="caption" color="textMuted">
        {label}
      </QCText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsRow: {
    flexDirection: 'row',
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badgeCell: {
    width: '31%',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  badgeIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
