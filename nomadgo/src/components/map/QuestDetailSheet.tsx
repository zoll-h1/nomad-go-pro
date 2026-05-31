/**
 * Quest detail bottom-sheet. The MVP version uses a React Native Modal
 * with a slide-from-bottom card; Phase 5 will upgrade to @gorhom/bottom-sheet
 * with snap points.
 */
import React from 'react';
import { Modal, View, StyleSheet, Pressable } from 'react-native';
import { Quest } from '../../types';
import { colors, radius, spacing } from '../../theme';
import { QCText } from '../ui/Text';
import { Button } from '../ui/Button';
import { Pill } from '../ui/Badge';
import { QuestTypeIcon } from '../quest/QuestTypeIcon';
import { formatDistance } from '../../lib/distance';

interface Props {
  quest: Quest | null;
  distanceM?: number;
  onClose: () => void;
  onAccept: (quest: Quest) => void;
}

export function QuestDetailSheet({ quest, distanceM, onClose, onAccept }: Props) {
  const inRange = distanceM != null && distanceM <= 100;
  return (
    <Modal
      visible={!!quest}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        {quest && (
          <>
            <View style={styles.handle} />
            <View style={styles.header}>
              <QuestTypeIcon type={quest.type} chaos={quest.chaos_mode} size={52} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <QCText variant="h1" numberOfLines={2}>
                  {quest.title}
                </QCText>
                <View style={styles.metaRow}>
                  <Pill label={`${quest.xp_reward} XP`} color={colors.bgElevated} textColor={colors.xp} />
                  <Pill label={quest.difficulty.toUpperCase()} color={colors.bgElevated} textColor={colors.text} />
                  {distanceM != null && (
                    <Pill
                      label={formatDistance(distanceM)}
                      color={inRange ? colors.success : colors.bgElevated}
                      textColor={inRange ? '#0B1020' : colors.text}
                    />
                  )}
                  {quest.chaos_mode && (
                    <Pill label="CHAOS" color={colors.questChaos} textColor="#0B1020" />
                  )}
                </View>
              </View>
            </View>

            <QCText variant="body" color="textMuted" style={{ marginVertical: spacing.lg }}>
              {quest.description}
            </QCText>

            <View style={styles.row}>
              <Button title="Dismiss" variant="ghost" onPress={onClose} style={{ flex: 1 }} />
              <View style={{ width: spacing.md }} />
              <Button
                title={inRange ? 'Accept Quest' : 'Walk Closer'}
                onPress={() => onAccept(quest)}
                disabled={!inRange && !__DEV__}
                style={{ flex: 1.4 }}
              />
            </View>

            <QCText variant="caption" color="textDim" style={{ marginTop: spacing.sm, textAlign: 'center' }}>
              {inRange
                ? 'You are within range. Tap accept to begin.'
                : 'Get within 100 m to accept this quest.'}
            </QCText>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
