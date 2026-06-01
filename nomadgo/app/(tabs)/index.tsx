import React, { useCallback, useState } from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../src/theme';
import { QCText, Button, ScreenHeader, useToast } from '../../src/components/ui';
import { Pill } from '../../src/components/ui/Badge';
import { BishkekNomadMap } from '../../src/components/map/BishkekNomadMap';
import { QuestDetailSheet } from '../../src/components/map/QuestDetailSheet';
import { isMockMode } from '../../src/lib/data';
import { useLocationStore } from '../../src/stores/locationStore';
import { useQuestStore } from '../../src/stores/questStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { Quest } from '../../src/types';
import { distanceMeters } from '../../src/lib/distance';
import { useLocation } from '../../src/hooks/useLocation';
import { useQuestSync } from '../../src/hooks/useQuestSync';
import { useExpiringQuests } from '../../src/hooks/useExpiringQuests';

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  useLocation({ enabled: true });

  const lat = useLocationStore((s) => s.lat);
  const lng = useLocationStore((s) => s.lng);
  const isMocked = useLocationStore((s) => s.isMocked);
  const snapToDemoOrigin = useLocationStore((s) => s.snapToDemoOrigin);
  const useDemoLocation = useSettingsStore((s) => s.useDemoLocation);
  const profile = usePlayerStore((s) => s.profile);
  const setActive = useQuestStore((s) => s.setActive);

  const { visibleQuests, loading, refresh } = useQuestSync(50);
  const player = { lat, lng };
  const [selected, setSelected] = useState<Quest | null>(null);
  const [recenterToken, setRecenterToken] = useState(0);

  const { urgentIds } = useExpiringQuests(visibleQuests);

  const recenter = useCallback(() => {
    snapToDemoOrigin();
    setRecenterToken((t) => t + 1);
    refresh();
    toast.show('Flying to Bishkek quest zone', 'success');
  }, [snapToDemoOrigin, refresh, toast]);

  const onAccept = (quest: Quest) => {
    setSelected(null);
    setActive(quest, {
      user_id: profile.id,
      quest_id: quest.id,
      accepted_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      status: 'in_progress',
    });
    router.push(`/quest/${quest.id}`);
  };

  const selectedDist = selected
    ? distanceMeters(lat, lng, selected.lat, selected.lng)
    : undefined;

  const locationLabel = useDemoLocation
    ? 'Simulating walk'
    : isMocked || isMockMode
      ? 'Bishkek demo'
      : 'Live GPS';

  const tabClearance = 64 + insets.bottom;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Bishkek"
        subtitle={
          loading && visibleQuests.length === 0
            ? 'Loading nomad quests…'
            : `${visibleQuests.length} quests · pinch to zoom · drag to pan`
        }
        right={
          <>
            <Pill
              label={locationLabel}
              color={useDemoLocation ? colors.warning : colors.bgElevated}
              textColor={colors.text}
            />
            <Pressable onPress={() => router.push('/leaderboard')} style={styles.iconBtn}>
              <Ionicons name="trophy-outline" size={20} color={colors.text} />
            </Pressable>
          </>
        }
      />

      <View style={styles.mapWrap}>
        {loading && visibleQuests.length === 0 ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <QCText variant="body" color="textMuted" style={{ marginTop: spacing.md }}>
              Loading Bishkek…
            </QCText>
          </View>
        ) : visibleQuests.length === 0 ? (
          <View style={styles.centered}>
            <Ionicons name="map-outline" size={48} color={colors.textDim} />
            <QCText variant="h2" style={{ marginTop: spacing.md }}>
              No quests loaded
            </QCText>
            <Button title="Load Bishkek quests" onPress={refresh} style={{ marginTop: spacing.lg }} />
          </View>
        ) : (
          <BishkekNomadMap
            player={player}
            quests={visibleQuests}
            urgentIds={urgentIds}
            onPressQuest={setSelected}
            recenterToken={recenterToken}
          />
        )}
      </View>

      <View style={[styles.fabRow, { bottom: tabClearance }]}>
        <Pressable onPress={recenter} style={styles.fabSecondary} accessibilityLabel="Recenter on Bishkek">
          <Ionicons name="locate" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => router.push('/quest/create')}
          style={styles.fabPrimary}
          accessibilityLabel="Create quest"
        >
          <Ionicons name="add" size={28} color={colors.text} />
        </Pressable>
      </View>

      <QuestDetailSheet
        quest={selected}
        distanceM={selectedDist}
        onClose={() => setSelected(null)}
        onAccept={onAccept}
        isMocked={isMocked || isMockMode}
        useDemoLocation={useDemoLocation}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgElevated,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mapWrap: {
    flex: 1,
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#0f1419',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  fabRow: {
    position: 'absolute',
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  fabSecondary: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPrimary: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primaryDark,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
});
