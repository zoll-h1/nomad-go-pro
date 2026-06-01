import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { QCText, Card, Button, ScreenHeader, SettingRow } from '../../src/components/ui';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { BADGES, BadgeType } from '../../src/types/badge';
import { RANKS, rankForLevel } from '../../src/types';
import { isMockMode } from '../../src/lib/data';

export default function ProfileScreen() {
  const router = useRouter();
  const profile = usePlayerStore((s) => s.profile);
  const badges = usePlayerStore((s) => s.badges);
  const completed = usePlayerStore((s) => s.completedQuestIds.length);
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
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Profile" subtitle={`${rank.title} · ${profile.city}`} />

        <View style={styles.hero}>
          <View style={styles.avatar}>
            <QCText variant="display">{profile.username.slice(0, 1).toUpperCase()}</QCText>
          </View>
          <QCText variant="h1" style={{ marginTop: spacing.md }}>
            {profile.username}
          </QCText>
        </View>

        <Card>
          <View style={styles.rowBetween}>
            <QCText variant="caption" color="textMuted">
              Level {profile.level}
            </QCText>
            <QCText variant="caption" color="textMuted">
              {next ? `${profile.xp} / ${next.xpRequired} XP` : 'Max rank'}
            </QCText>
          </View>
          <ProgressBar value={progress} />
          <View style={styles.stats}>
            <Stat label="XP" value={String(profile.xp)} />
            <Stat label="Streak" value={`${profile.streak}d`} />
            <Stat label="Done" value={String(completed)} />
            <Stat label="Badges" value={String(badges.length)} />
          </View>
        </Card>

        <Section title="Quick actions">
          <View style={styles.actionGrid}>
            <Button
              title="Leaderboard"
              variant="secondary"
              onPress={() => router.push('/leaderboard')}
              style={styles.actionBtn}
            />
            <Button
              title="Create quest"
              variant="secondary"
              onPress={() => router.push('/quest/create')}
              style={styles.actionBtn}
            />
          </View>
        </Section>

        <Section title="Badges">
          <View style={styles.badgeGrid}>
            {(Object.keys(BADGES) as BadgeType[]).map((type) => {
              const owned = badges.includes(type);
              return (
                <Card
                  key={type}
                  padded
                  style={[styles.badgeCell, !owned && styles.badgeLocked]}
                >
                  <QCText variant="h2" style={{ textAlign: 'center' }}>
                    {BADGES[type].emoji}
                  </QCText>
                  <QCText variant="bodySm" style={styles.badgeTitle} numberOfLines={2}>
                    {BADGES[type].title}
                  </QCText>
                </Card>
              );
            })}
          </View>
        </Section>

        <Section title="Preferences">
          <Card>
            <SettingRow
              label="Chaos quests"
              description="Fun optional quests mixed into your feed."
              value={chaosMode}
              onValueChange={toggleChaos}
            />
            <View style={styles.divider} />
            <SettingRow
              label="Location simulation"
              description={
                isMockMode
                  ? 'Walk the demo city without real GPS (recommended indoors).'
                  : 'Use when testing without moving.'
              }
              value={useDemoLocation}
              onValueChange={toggleDemoLocation}
              accent="warning"
            />
          </Card>
        </Section>

        {isMockMode && (
          <Section title="Developer">
            <Card>
              <SettingRow
                label="Admin tools"
                description="AI quest generation and team admin screens."
                value={adminMode}
                onValueChange={setAdminMode}
              />
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                <Button title="Social feed" variant="ghost" onPress={() => router.push('/social')} />
                <Button title="Teams" variant="ghost" onPress={() => router.push('/team')} />
                {adminMode && (
                  <Button
                    title="AI quest generator"
                    variant="ghost"
                    onPress={() => router.push('/quest/generate')}
                  />
                )}
              </View>
            </Card>
          </Section>
        )}

        <QCText variant="caption" color="textDim" style={styles.version}>
          NomadGo · v0.2
        </QCText>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <QCText variant="h2" style={styles.sectionTitle}>
        {title}
      </QCText>
      {children}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <QCText variant="h2">{value}</QCText>
      <QCText variant="caption" color="textMuted">
        {label}
      </QCText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    paddingBottom: spacing.xxxl,
  },
  hero: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.primaryDark,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  stat: { flex: 1 },
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.sm,
  },
  actionGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: { flex: 1 },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badgeCell: {
    width: '31%',
    alignItems: 'center',
    minHeight: 88,
  },
  badgeLocked: {
    opacity: 0.4,
  },
  badgeTitle: {
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  version: {
    textAlign: 'center',
    marginTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
});
