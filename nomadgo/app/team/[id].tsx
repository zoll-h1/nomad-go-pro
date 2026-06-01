import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import {
  acceptTeamQuest,
  completeTeamQuestRole,
  getTeam,
  getTeamMembers,
  getTeamQuests,
  joinTeam,
} from '../../src/lib/teams';
import { fetchAllQuests } from '../../src/lib/data';
import { usePlayerStore } from '../../src/stores/playerStore';
import { Team, TeamMember, TeamQuest, DEFAULT_TEAM_ROLES } from '../../src/types/team';
import { Quest } from '../../src/types';

export default function TeamRoomScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = usePlayerStore((s) => s.profile);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [teamQuests, setTeamQuests] = useState<TeamQuest[]>([]);
  const [allQuests, setAllQuests] = useState<Quest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyRole, setBusyRole] = useState<string | null>(null);

  const reload = async () => {
    if (!id) return;
    try {
      const [t, m, q, all] = await Promise.all([
        getTeam(id),
        getTeamMembers(id),
        getTeamQuests(id),
        fetchAllQuests(),
      ]);
      setTeam(t);
      setMembers(m);
      setTeamQuests(q);
      setAllQuests(all);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load team');
    }
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isMember = members.some((m) => m.user_id === profile.id);

  const onJoin = async () => {
    if (!id) return;
    try {
      await joinTeam(id, profile.id, profile.username);
      await reload();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to join');
    }
  };

  const onAcceptQuest = async (q: Quest) => {
    if (!id) return;
    try {
      await acceptTeamQuest(id, q.id);
      await reload();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to accept');
    }
  };

  const onCompleteRole = async (tq: TeamQuest, role: string) => {
    setBusyRole(`${tq.id}:${role}`);
    try {
      await completeTeamQuestRole(tq.id, role, profile.id, null);
      await reload();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to complete role');
    } finally {
      setBusyRole(null);
    }
  };

  if (!team) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <QCText>{error ?? 'Loading team...'}</QCText>
          <View style={{ marginTop: spacing.md }}>
            <Button title="Back" variant="ghost" onPress={() => router.back()} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const bossSuggestions = allQuests.filter((q) => q.type === 'boss').slice(0, 3);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}>
        <Pressable onPress={() => router.back()}>
          <QCText variant="caption" color="textMuted">{'< BACK'}</QCText>
        </Pressable>
        <QCText variant="h1" style={{ marginTop: spacing.sm }}>{team.name}</QCText>
        <View style={{ flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs }}>
          <Pill label={team.city.toUpperCase()} color={colors.bgElevated} textColor={colors.text} />
          <Pill label={`${members.length} MEMBERS`} color={colors.bgElevated} textColor={colors.textMuted} />
          <Pill
            label={isMember ? 'YOU JOINED' : 'GUEST'}
            color={isMember ? colors.success : colors.warning}
            textColor="#0B1020"
          />
        </View>

        {!isMember && (
          <View style={{ marginTop: spacing.md }}>
            <Button title="Join this team" onPress={onJoin} />
          </View>
        )}

        <QCText variant="h2" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>Members</QCText>
        <Card>
          {members.map((m, i) => (
            <View key={`${m.user_id}-${i}`} style={[styles.row, i > 0 && styles.divider]}>
              <View style={styles.avatar}>
                <QCText variant="caption" style={{ color: '#0B1020' }}>
                  {(m.username ?? m.user_id).slice(0, 2).toUpperCase()}
                </QCText>
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <QCText variant="body">{m.username ?? m.user_id.slice(0, 8)}</QCText>
                <QCText variant="caption" color="textMuted">{m.role.toUpperCase()}</QCText>
              </View>
            </View>
          ))}
        </Card>

        <QCText variant="h2" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>Active Team Quests</QCText>
        {teamQuests.length === 0 ? (
          <Card>
            <QCText color="textMuted">No active team quests. Accept a boss below.</QCText>
          </Card>
        ) : (
          teamQuests.map((tq) => (
            <Card key={tq.id} style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <QCText variant="h2">{tq.quest?.title ?? tq.quest_id}</QCText>
                  <QCText variant="caption" color="textMuted">
                    {(tq.quest?.xp_reward ?? 0)} XP base · {tq.status.toUpperCase()}
                  </QCText>
                </View>
                <Pill
                  label={tq.status === 'completed' ? 'DONE' : 'OPEN'}
                  color={tq.status === 'completed' ? colors.success : colors.warning}
                  textColor="#0B1020"
                />
              </View>
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                {tq.roles.map((r) => {
                  const done = !!r.completed_at;
                  const isYou = r.user_id === profile.id;
                  return (
                    <View key={r.id} style={styles.roleRow}>
                      <View style={{ flex: 1 }}>
                        <QCText variant="body">{r.role_name.toUpperCase()}</QCText>
                        <QCText variant="caption" color="textMuted">
                          {done
                            ? `Completed by ${isYou ? 'you' : (r.user_id ?? '—')}`
                            : 'Open'}
                        </QCText>
                      </View>
                      {!done && (
                        <Button
                          title={busyRole === `${tq.id}:${r.role_name}` ? '...' : 'Take role'}
                          variant="secondary"
                          onPress={() => onCompleteRole(tq, r.role_name)}
                        />
                      )}
                      {done && <Pill label="DONE" color={colors.success} textColor="#0B1020" />}
                    </View>
                  );
                })}
              </View>
            </Card>
          ))
        )}

        <QCText variant="h2" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
          Accept a Boss Together
        </QCText>
        {bossSuggestions.map((q) => (
          <Card key={q.id} style={{ marginBottom: spacing.sm }}>
            <QCText variant="h2">{q.title}</QCText>
            <QCText variant="bodySm" color="textMuted" style={{ marginTop: spacing.xs }}>
              {q.description}
            </QCText>
            <View style={{ marginTop: spacing.sm, flexDirection: 'row', gap: spacing.xs }}>
              <Pill label={`${q.xp_reward} XP`} color={colors.bgElevated} textColor={colors.xp} />
              <Pill label={`ROLES: ${DEFAULT_TEAM_ROLES.length}`} color={colors.bgElevated} textColor={colors.text} />
            </View>
            <View style={{ marginTop: spacing.sm }}>
              <Button title="Take it on as a team" onPress={() => onAcceptQuest(q)} />
            </View>
          </Card>
        ))}

        {error && (
          <View style={{ marginTop: spacing.md }}>
            <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
  },
});
