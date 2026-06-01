import React, { useState } from 'react';
import { View, StyleSheet, TextInput, ScrollView, Pressable, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import { useLocationStore } from '../../src/stores/locationStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useQuestStore } from '../../src/stores/questStore';
import { QUEST_XP, QuestType } from '../../src/types';
import { createQuest } from '../../src/lib/data';

const TYPES: QuestType[] = ['scan', 'trivia', 'photo', 'puzzle', 'social', 'boss'];

const LEVEL_GATE = 10;

export default function CreateQuestScreen() {
  const router = useRouter();
  const player = useLocationStore((s) => ({ lat: s.lat, lng: s.lng }));
  const profile = usePlayerStore((s) => s.profile);
  const setNearby = useQuestStore((s) => s.setNearby);
  const nearby = useQuestStore((s) => s.nearby);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<QuestType>('trivia');
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [chaos, setChaos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const locked = profile.level < LEVEL_GATE;
  const needsPrompt = type === 'trivia' || type === 'puzzle' || type === 'boss';

  const submit = async () => {
    setError(null);
    setOkMsg(null);
    if (locked) {
      setError(`Quest creation unlocks at Level ${LEVEL_GATE}. Keep walking.`);
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }
    if (needsPrompt && (!prompt.trim() || !answer.trim())) {
      setError('This quest type needs both a prompt and an expected answer.');
      return;
    }
    setBusy(true);
    try {
      const created = await createQuest({
        title: title.trim(),
        description: description.trim(),
        type,
        lat: player.lat,
        lng: player.lng,
        chaos,
        prompt: needsPrompt ? prompt.trim() : null,
        answer: needsPrompt ? answer.trim() : null,
      });
      // Echo it into the nearby store so the map immediately shows the pin.
      setNearby([...nearby, created]);
      setOkMsg('Quest dropped. It is live on the map.');
      setTitle('');
      setDescription('');
      setPrompt('');
      setAnswer('');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to create quest.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <QCText variant="h1">Drop a Quest</QCText>
        <QCText variant="bodySm" color="textMuted" style={{ marginTop: spacing.xs }}>
          Anchored to your current location. Other nomads will see it on the map.
        </QCText>

        {locked && (
          <Card style={{ marginTop: spacing.lg, backgroundColor: colors.bgElevated }}>
            <QCText variant="caption" color="warning">LOCKED</QCText>
            <QCText variant="body" style={{ marginTop: spacing.xs }}>
              You unlock quest creation at Level {LEVEL_GATE} (City Hunter). You are Level {profile.level}.
            </QCText>
            <QCText variant="caption" color="textDim" style={{ marginTop: spacing.xs }}>
              Server-side RLS enforces this too — see supabase/migrations/002_rls.sql.
            </QCText>
          </Card>
        )}

        <View style={{ marginTop: spacing.xl }}>
          <QCText variant="caption" color="textMuted">QUEST TYPE</QCText>
          <View style={styles.typeRow}>
            {TYPES.map((t) => (
              <Pressable key={t} onPress={() => setType(t)}>
                <Pill
                  label={`${t.toUpperCase()} ${QUEST_XP[t]}XP`}
                  color={type === t ? colors.primary : colors.bgElevated}
                  textColor={type === t ? colors.text : colors.textMuted}
                />
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <QCText variant="caption" color="textMuted">TITLE</QCText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="The Hidden Mural"
            placeholderTextColor={colors.textDim}
            style={styles.input}
          />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <QCText variant="caption" color="textMuted">DESCRIPTION</QCText>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Find the mural on Walnut St and answer: what year was it painted?"
            placeholderTextColor={colors.textDim}
            multiline
            style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
          />
        </View>

        {needsPrompt && (
          <>
            <View style={{ marginTop: spacing.lg }}>
              <QCText variant="caption" color="textMuted">PROMPT</QCText>
              <TextInput
                value={prompt}
                onChangeText={setPrompt}
                placeholder="What year was the mural painted?"
                placeholderTextColor={colors.textDim}
                style={styles.input}
              />
            </View>
            <View style={{ marginTop: spacing.lg }}>
              <QCText variant="caption" color="textMuted">EXPECTED ANSWER</QCText>
              <TextInput
                value={answer}
                onChangeText={setAnswer}
                placeholder="2019"
                placeholderTextColor={colors.textDim}
                style={styles.input}
                autoCapitalize="characters"
              />
            </View>
          </>
        )}

        <Card style={{ marginTop: spacing.lg }}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <QCText variant="body">Chaos Mode</QCText>
              <QCText variant="bodySm" color="textMuted">
                Tag this quest as chaos so it shows up when Chaos Mode is on.
              </QCText>
            </View>
            <Switch
              value={chaos}
              onValueChange={setChaos}
              trackColor={{ false: colors.border, true: colors.warning }}
              thumbColor={chaos ? colors.warning : colors.textMuted}
            />
          </View>
        </Card>

        <Card style={{ marginTop: spacing.lg }}>
          <QCText variant="caption" color="textMuted">LOCATION (auto from GPS)</QCText>
          <QCText variant="body" style={{ marginTop: spacing.xs }}>
            {player.lat.toFixed(5)}, {player.lng.toFixed(5)}
          </QCText>
          <QCText variant="bodySm" color="textMuted">
            Pulled from your current GPS. Anyone within 50–100m can accept this quest.
          </QCText>
        </Card>

        {okMsg && (
          <View style={{ marginTop: spacing.md }}>
            <Pill label={okMsg.toUpperCase()} color={colors.success} textColor="#0B1020" />
          </View>
        )}
        {error && (
          <View style={{ marginTop: spacing.md }}>
            <Pill label={error.toUpperCase()} color={colors.danger} textColor="#1a0000" />
          </View>
        )}

        <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
          <Button title={busy ? 'Dropping...' : 'Drop Quest'} loading={busy} size="lg" onPress={submit} disabled={locked} />
          <Button title="Done" variant="ghost" onPress={() => router.back()} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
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
  row: { flexDirection: 'row', alignItems: 'center' },
});
