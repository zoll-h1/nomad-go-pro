import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TextInput, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, radius, spacing } from '../../src/theme';
import { QCText } from '../../src/components/ui/Text';
import { Card } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Pill } from '../../src/components/ui/Badge';
import { useLocationStore } from '../../src/stores/locationStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useQuestStore } from '../../src/stores/questStore';
import { hasAnthropic } from '../../src/lib/env';
import { generateQuestDrafts, AiQuestDraft } from '../../src/lib/ai';
import { bulkCreateQuests } from '../../src/lib/data';

const STYLES = ['spooky', 'fitness', 'scavenger', 'exam-week chaos', 'tourist warmup'];

export default function AIQuestScreen() {
  const router = useRouter();
  const player = useLocationStore((s) => ({ lat: s.lat, lng: s.lng }));
  const city = useSettingsStore((s) => s.city);
  const adminMode = useSettingsStore((s) => s.adminMode);
  const profile = usePlayerStore((s) => s.profile);
  const setNearby = useQuestStore((s) => s.setNearby);
  const nearby = useQuestStore((s) => s.nearby);
  const [style, setStyle] = useState('scavenger');
  const [drafts, setDrafts] = useState<AiQuestDraft[]>([]);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  if (!adminMode) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <QCText variant="h2">Admin-only</QCText>
          <QCText color="textMuted" style={{ marginTop: spacing.sm, textAlign: 'center' }}>
            Enable Admin Mode in the Profile tab to access AI quest generation.
          </QCText>
          <View style={{ marginTop: spacing.lg }}>
            <Button title="Back" variant="ghost" onPress={() => router.back()} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const onGenerate = async () => {
    setBusy(true);
    setError(null);
    setOkMsg(null);
    try {
      const result = await generateQuestDrafts({
        lat: player.lat,
        lng: player.lng,
        city,
        style,
        count: 3,
      });
      setDrafts(result);
      setSelected(Object.fromEntries(result.map((_, i) => [i, true])));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      setBusy(false);
    }
  };

  const onApprove = async () => {
    if (profile.level < 10) {
      setError('You must be Level 10+ to publish quests.');
      return;
    }
    const chosen = drafts.filter((_, i) => selected[i]);
    if (chosen.length === 0) {
      setError('Pick at least one draft to publish.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await bulkCreateQuests(chosen);
      setNearby([...nearby, ...created]);
      setOkMsg(`Published ${created.length} quest${created.length === 1 ? '' : 's'}.`);
      setDrafts([]);
      setSelected({});
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Publish failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}>
        <QCText variant="h1">AI Quest Generation</QCText>
        <QCText variant="bodySm" color="textMuted" style={{ marginTop: spacing.xs }}>
          Anthropic Claude drafts {3} location-aware quests for the current GPS pin. Review then bulk publish.
        </QCText>
        <View style={{ marginTop: spacing.sm }}>
          <Pill
            label={hasAnthropic ? 'ANTHROPIC: LIVE' : 'ANTHROPIC: MOCK (no key)'}
            color={hasAnthropic ? colors.success : colors.warning}
            textColor="#0B1020"
          />
        </View>

        <Card style={{ marginTop: spacing.lg }}>
          <QCText variant="caption" color="textMuted">CITY</QCText>
          <QCText variant="body">{city}</QCText>
          <QCText variant="caption" color="textMuted" style={{ marginTop: spacing.sm }}>GPS</QCText>
          <QCText variant="body">{player.lat.toFixed(5)}, {player.lng.toFixed(5)}</QCText>
        </Card>

        <View style={{ marginTop: spacing.lg }}>
          <QCText variant="caption" color="textMuted">STYLE / VIBE</QCText>
          <View style={styles.row}>
            {STYLES.map((s) => (
              <Pressable key={s} onPress={() => setStyle(s)}>
                <Pill
                  label={s.toUpperCase()}
                  color={style === s ? colors.primary : colors.bgElevated}
                  textColor={style === s ? colors.text : colors.textMuted}
                />
              </Pressable>
            ))}
          </View>
          <TextInput
            value={style}
            onChangeText={setStyle}
            placeholder="custom: e.g. 'rainy day, low energy, photo-heavy'"
            placeholderTextColor={colors.textDim}
            style={styles.input}
          />
        </View>

        <View style={{ marginTop: spacing.lg }}>
          <Button title={busy ? 'Generating...' : 'Generate 3 quest drafts'} loading={busy} onPress={onGenerate} />
        </View>

        {drafts.length > 0 && (
          <View style={{ marginTop: spacing.lg }}>
            <QCText variant="h2">Drafts</QCText>
            {drafts.map((d, i) => (
              <Pressable key={i} onPress={() => setSelected({ ...selected, [i]: !selected[i] })}>
                <Card style={{ marginTop: spacing.sm }}>
                  <View style={styles.row}>
                    <Pill
                      label={d.type.toUpperCase()}
                      color={selected[i] ? colors.primary : colors.bgElevated}
                      textColor={selected[i] ? colors.text : colors.textMuted}
                    />
                    {d.chaos && (
                      <Pill label="CHAOS" color={colors.warning} textColor="#0B1020" />
                    )}
                    <View style={{ flex: 1 }} />
                    <Pill
                      label={selected[i] ? 'INCLUDED' : 'SKIPPED'}
                      color={selected[i] ? colors.success : colors.bgElevated}
                      textColor={selected[i] ? '#0B1020' : colors.textMuted}
                    />
                  </View>
                  <QCText variant="h2" style={{ marginTop: spacing.sm }}>{d.title}</QCText>
                  <QCText variant="body" color="textMuted" style={{ marginTop: spacing.xs }}>{d.description}</QCText>
                  {d.prompt && (
                    <QCText variant="bodySm" style={{ marginTop: spacing.sm }}>
                      Prompt: <QCText weight="700">{d.prompt}</QCText>
                    </QCText>
                  )}
                  {d.answer && (
                    <QCText variant="bodySm" style={{ marginTop: spacing.xs }}>
                      Expected: <QCText weight="700">{d.answer}</QCText>
                    </QCText>
                  )}
                  {d.rationale && (
                    <QCText variant="caption" color="textDim" style={{ marginTop: spacing.sm }}>
                      Rationale: {d.rationale}
                    </QCText>
                  )}
                </Card>
              </Pressable>
            ))}
            <View style={{ marginTop: spacing.lg }}>
              <Button title={busy ? 'Publishing...' : 'Publish selected'} loading={busy} onPress={onApprove} size="lg" />
            </View>
          </View>
        )}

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
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' },
  input: {
    marginTop: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    fontSize: 16,
  },
});
