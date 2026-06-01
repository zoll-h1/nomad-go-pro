import React from 'react';
import { Modal, View, StyleSheet, Pressable, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Quest } from '../../types';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { Button } from '../ui/Button';
import { Pill } from '../ui/Badge';
import { QuestTypeIcon } from '../quest/QuestTypeIcon';
import { formatDistance } from '../../lib/distance';
import { canAcceptQuest } from '../../lib/demoHelpers';

interface Props {
  quest: Quest | null;
  distanceM?: number;
  onClose: () => void;
  onAccept: (quest: Quest) => void;
  isMocked?: boolean;
  useDemoLocation?: boolean;
}

export function QuestDetailSheet({
  quest,
  distanceM,
  onClose,
  onAccept,
  isMocked = false,
  useDemoLocation = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const dist = distanceM ?? 9999;
  const inRange = canAcceptQuest(dist, isMocked, useDemoLocation);

  return (
    <Modal visible={!!quest} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.xl) }]}>
          {quest && (
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
              <View style={styles.handle} />
              <View style={styles.header}>
                <QuestTypeIcon type={quest.type} chaos={quest.chaos_mode} size={52} />
                <View style={styles.headerText}>
                  <QCText variant="h1" numberOfLines={2}>
                    {quest.title}
                  </QCText>
                  <View style={styles.metaRow}>
                    <Pill label={`${quest.xp_reward} XP`} color={colors.bgElevated} textColor={colors.xp} />
                    <Pill label={quest.difficulty.toUpperCase()} color={colors.bgElevated} textColor={colors.text} />
                    <Pill
                      label={formatDistance(dist)}
                      color={inRange ? colors.success : colors.bgElevated}
                      textColor={inRange ? '#0B1020' : colors.text}
                    />
                    {quest.chaos_mode && (
                      <Pill label="CHAOS" color={colors.questChaos} textColor="#0B1020" />
                    )}
                  </View>
                </View>
              </View>

              <QCText variant="body" color="textMuted" style={styles.description}>
                {quest.description}
              </QCText>

              {!inRange && (
                <QCText variant="caption" color="warning" style={styles.hint}>
                  Get within range to accept. Turn on location simulation in Profile if you are testing indoors.
                </QCText>
              )}

              <View style={styles.row}>
                <Button title="Dismiss" variant="secondary" onPress={onClose} style={styles.btnHalf} />
                <Button
                  title={inRange ? 'Accept Quest' : `Too far (${formatDistance(dist)})`}
                  onPress={() => inRange && onAccept(quest)}
                  disabled={!inRange}
                  style={styles.btnPrimary}
                  size="lg"
                />
              </View>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    maxHeight: '78%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    alignSelf: 'center',
    width: 48,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  headerText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  description: {
    marginVertical: spacing.lg,
  },
  hint: {
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  btnHalf: {
    flex: 1,
  },
  btnPrimary: {
    flex: 1.5,
  },
});
