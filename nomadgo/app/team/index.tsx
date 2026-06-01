import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TextInput, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import { listTeams, createTeam, joinTeam } from '../../src/lib/teams';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { Team } from '../../src/types/team';

export default function TeamsScreen() {
  const router = useRouter();
  const city = useSettingsStore((s) => s.city);
  const profile = usePlayerStore((s) => s.profile);
  const [teams, setTeams] = useState<Team[]>([]);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setTeams(await listTeams(city));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load teams');
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city]);

  const create = async () => {
    if (!newName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const t = await createTeam(newName.trim(), city);
      setNewName('');
      await load();
      router.push(`/team/${t.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create');
    } finally {
      setBusy(false);
    }
  };

  const join = async (team: Team) => {
    try {
      await joinTeam(team.id, profile.id, profile.username);
      router.push(`/team/${team.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to join');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <QCText variant="h1">Teams</QCText>
        <QCText variant="bodySm" color="textMuted">
          Squad up. Multi-role quests pay 1.25x XP to every member.
        </QCText>
      </View>

      <Card style={{ margin: spacing.lg }}>
        <QCText variant="caption" color="textMuted">START A NEW TEAM</QCText>
        <TextInput
          value={newName}
          onChangeText={setNewName}
          placeholder="Almaty Night Runners"
          placeholderTextColor={colors.textDim}
          style={styles.input}
        />
        <View style={{ marginTop: spacing.sm }}>
          <Button title={busy ? 'Creating...' : `Create team in ${city}`} loading={busy} onPress={create} />
        </View>
        {error && (
          <View style={{ marginTop: spacing.sm }}>
            <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />
          </View>
        )}
      </Card>

      <FlatList
        data={teams}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.sm }}
        renderItem={({ item }) => (
          <Card>
            <Pressable onPress={() => router.push(`/team/${item.id}`)}>
              <QCText variant="h2">{item.name}</QCText>
              <View style={{ flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs }}>
                <Pill label={item.city.toUpperCase()} color={colors.bgElevated} textColor={colors.text} />
                <Pill label="OPEN" color={colors.success} textColor="#0B1020" />
              </View>
              <View style={{ marginTop: spacing.sm, flexDirection: 'row', gap: spacing.sm }}>
                <Button title="Open" variant="secondary" onPress={() => router.push(`/team/${item.id}`)} />
                <Button title="Join" onPress={() => join(item)} />
              </View>
            </Pressable>
          </Card>
        )}
        ListEmptyComponent={
          <View style={{ padding: spacing.xl, alignItems: 'center' }}>
            <QCText color="textMuted">No teams in {city} yet. Create the first one.</QCText>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md },
  input: {
    marginTop: spacing.xs,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
});
